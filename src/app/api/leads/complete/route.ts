// POST /api/leads/complete — Partner schließt einen Auftrag ab
// Bei Provision (percentage): speichert invoice_amount und berechnet commission_amount
// Bei Fixpreis / Kostenlos: erlaubt Abschluss ohne Rechnungsbetrag

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { getLeadPricing } from '@/lib/pricing';
import { findMasterForUser } from '@/lib/security';
import {
    chargePartnerCardOffSession,
    formatEurDe,
    planPartnerPayment,
} from '@/lib/stripe/partnerBilling';
import { escapeTelegramHtml as esc, notifyAdminTelegram } from '@/lib/telegram';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const { leadId, invoiceAmount } = await req.json();

        if (!leadId) {
            return NextResponse.json({ error: 'Lead-ID fehlt.' }, { status: 400 });
        }

        const supabase = supabaseAdmin();

        const { data: master } = await findMasterForUser(
            supabase,
            user,
            'id, user_id, name, firma, email, billing_model, credits'
        );

        if (!master) {
            return NextResponse.json({ error: 'Kein Partner-Profil gefunden.' }, { status: 403 });
        }

        const { data: lead, error: fetchError } = await supabase
            .from('leads')
            .select('id, status, master_id, schaedling, plz, billing_override_type, billing_override_value')
            .eq('id', leadId)
            .eq('master_id', master.id)
            .maybeSingle();

        if (fetchError || !lead) {
            return NextResponse.json({ error: 'Lead nicht gefunden.' }, { status: 404 });
        }

        if (lead.status === 'abgeschlossen') {
            return NextResponse.json({ error: 'Auftrag ist bereits abgeschlossen.' }, { status: 409 });
        }

        if (lead.status === 'storniert') {
            return NextResponse.json({ error: 'Stornierte Aufträge können nicht abgeschlossen werden.' }, { status: 409 });
        }

        const pricing = getLeadPricing(
            lead.schaedling,
            master.billing_model || 'pay_per_lead',
            lead.billing_override_type,
            lead.billing_override_value
        );

        let amount = 0;
        let commissionRate = 0;
        let commissionAmount = 0;

        if (pricing.type === 'percentage') {
            amount = parseFloat(invoiceAmount);
            if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
                return NextResponse.json({ error: 'Ungültiger Rechnungsbetrag.' }, { status: 400 });
            }
            commissionRate = pricing.numericValue;
            commissionAmount = Math.round(amount * commissionRate * 100) / 100;
        } else {
            const parsed = parseFloat(invoiceAmount);
            amount = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        }

        const { error: updateError } = await supabase
            .from('leads')
            .update({
                status: 'abgeschlossen',
                invoice_amount: amount,
                commission_amount: commissionAmount,
                completed_at: new Date().toISOString(),
            })
            .eq('id', leadId)
            .eq('master_id', master.id);

        if (updateError) {
            console.error('[complete] Update error:', updateError);
            return NextResponse.json({ error: 'Fehler beim Abschließen.' }, { status: 500 });
        }

        let creditsDeducted = 0;
        let cardCharged = 0;
        let cardLast4: string | null = null;
        let cardChargeFailed = false;
        let cardChargeError: string | undefined;

        if (commissionAmount > 0) {
            const paymentPlan = await planPartnerPayment(supabase, master, commissionAmount, user);

            if (paymentPlan.canPay && paymentPlan.cardAmountToCharge > 0 && paymentPlan.card) {
                const charge = await chargePartnerCardOffSession({
                    card: paymentPlan.card,
                    amountEur: paymentPlan.cardAmountToCharge,
                    description: `Kammerjäger Structon Provision Lead #${lead.id} (${lead.schaedling || 'Auftrag'}, PLZ ${lead.plz})`,
                    receiptEmail: master.email || user.email,
                    metadata: {
                        type: 'lead_commission',
                        lead_id: String(lead.id),
                        master_id: String(master.id),
                        invoice_amount_eur: String(amount),
                        commission_eur: String(commissionAmount),
                        credits_used_eur: String(paymentPlan.creditsToUse),
                    },
                    idempotencyKey: `lead-complete-${lead.id}-m${master.id}`,
                });

                if (charge.success) {
                    cardCharged = paymentPlan.cardAmountToCharge;
                    cardLast4 = paymentPlan.card.last4;
                    creditsDeducted = paymentPlan.creditsToUse;
                } else {
                    // Auftrag bleibt abgeschlossen; offene Provision wird über das Guthabenkonto verbucht
                    cardChargeFailed = true;
                    cardChargeError = charge.error;
                    creditsDeducted = commissionAmount;
                    await notifyAdminTelegram(
                        `<b>Auto-Abbuchung (Provision) fehlgeschlagen</b>\n\n` +
                        `<b>Partner:</b> ${esc(master.firma || master.name || master.email || `#${master.id}`)}\n` +
                        `<b>Lead #${esc(lead.id)}</b> · PLZ ${esc(lead.plz)}\n` +
                        `<b>Provision:</b> ${esc(formatEurDe(commissionAmount))}\n` +
                        `<b>Grund:</b> ${esc(charge.error || charge.errorCode || 'Abgelehnt')}\n` +
                        `Betrag wurde als offener Saldo im Guthaben verbucht.`
                    );
                }
            } else {
                creditsDeducted = commissionAmount;
            }

            if (creditsDeducted > 0) {
                const newCredits = Math.round(((Number(master.credits) || 0) - creditsDeducted) * 100) / 100;
                await supabase
                    .from('masters')
                    .update({ credits: newCredits })
                    .eq('id', master.id);
            }
        }

        return NextResponse.json({
            success: true,
            invoiceAmount: amount,
            commissionAmount,
            commissionRate,
            payment: {
                creditsDeducted,
                cardCharged,
                cardLast4,
            },
            ...(cardChargeFailed ? { cardChargeFailed: true, cardChargeError } : {}),
        });
    } catch (err) {
        console.error('[leads/complete] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
