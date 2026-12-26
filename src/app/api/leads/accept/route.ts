// POST /api/leads/accept — Partner nimmt einen offenen oder zugewiesenen Lead an
// Atomare Vergabe (First-Come, First-Served): bei gleichzeitigem Klick gewinnt nur ein Partner.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { sendClientStatusUpdate, sendCompletionLinkEmail } from '@/lib/email/resend';
import { getLeadPricing } from '@/lib/pricing';
import { isB2BLead, isMasterInArea } from '@/lib/partnerMatching';
import { findMasterForUser } from '@/lib/security';
import {
    chargePartnerCardOffSession,
    planPartnerPayment,
} from '@/lib/stripe/partnerBilling';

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

        const { leadId } = await req.json();
        if (!leadId) {
            return NextResponse.json({ error: 'Lead-ID fehlt.' }, { status: 400 });
        }

        const supabase = supabaseAdmin();

        const { data: master } = await findMasterForUser(
            supabase,
            user,
            'id, user_id, name, firma, email, credits, billing_model, plz_bereiche, pests_handled, is_active'
        );

        if (!master) {
            return NextResponse.json({ error: 'Kein Partner-Profil gefunden.' }, { status: 403 });
        }

        if (master.is_active !== true) {
            return NextResponse.json(
                { error: 'Ihr Konto ist derzeit nicht aktiv. Bitte warten Sie auf die Freischaltung oder aktivieren Sie die Auftragsannahme in den Einstellungen.' },
                { status: 403 }
            );
        }

        // Lead abrufen (offen im Pool ODER direkt zugewiesen)
        const { data: lead, error: fetchError } = await supabase
            .from('leads')
            .select('*')
            .eq('id', leadId)
            .maybeSingle();

        if (fetchError || !lead) {
            return NextResponse.json({ error: 'Auftrag nicht gefunden.' }, { status: 404 });
        }

        // Schon von jemand anderem übernommen?
        if (lead.master_id !== null && lead.master_id !== master.id) {
            return NextResponse.json(
                { error: 'Dieser Auftrag wurde bereits von einem anderen Partner angenommen.' },
                { status: 409 }
            );
        }

        if (!['neu', 'unassigned'].includes(lead.status)) {
            return NextResponse.json(
                { error: 'Dieser Auftrag ist nicht mehr verfügbar.' },
                { status: 409 }
            );
        }

        // Bei offenen Pool-Leads prüfen, ob der Partner im Einsatzgebiet liegt
        if (lead.master_id === null) {
            if (isB2BLead(lead)) {
                return NextResponse.json({ error: 'Dieser Auftrag ist nicht für die Direktannahme freigegeben.' }, { status: 403 });
            }
            if (!isMasterInArea(master.plz_bereiche, lead.plz)) {
                return NextResponse.json({ error: 'Dieser Auftrag liegt außerhalb Ihres Einsatzgebiets.' }, { status: 403 });
            }
        }

        const pricing = getLeadPricing(
            lead.schaedling,
            master.billing_model || 'pay_per_lead',
            lead.billing_override_type,
            lead.billing_override_value
        );
        const deductAmount = pricing.type === 'fixed' ? pricing.numericValue : 0;

        // Zahlungsplan vor dem Claim prüfen (erst Guthaben, dann gespeicherte Stripe-Karte)
        const paymentPlan = await planPartnerPayment(supabase, master, deductAmount, user);
        if (!paymentPlan.canPay) {
            return NextResponse.json(
                { error: paymentPlan.error, code: paymentPlan.errorCode },
                { status: 402 }
            );
        }

        const originalStatus = lead.status;
        const originalMasterId = lead.master_id;

        // Atomares Claim: nur erfolgreich, wenn der Lead in genau diesem Moment noch frei ist
        let claimQuery = supabase
            .from('leads')
            .update({
                status: 'angenommen',
                master_id: master.id,
                accepted_at: new Date().toISOString(),
            })
            .eq('id', leadId)
            .in('status', ['neu', 'unassigned']);

        if (lead.master_id === null) {
            claimQuery = claimQuery.is('master_id', null);
        } else {
            claimQuery = claimQuery.eq('master_id', master.id);
        }

        const { data: claimedLead, error: updateError } = await claimQuery
            .select('*')
            .maybeSingle();

        if (updateError) {
            console.error('[accept] Update error:', updateError);
            return NextResponse.json({ error: 'Fehler beim Annehmen des Auftrags.' }, { status: 500 });
        }

        if (!claimedLead) {
            return NextResponse.json(
                { error: 'Zu spät – dieser Auftrag wurde gerade von einem anderen Partner angenommen.' },
                { status: 409 }
            );
        }

        // Erst nach gewonnenem Claim die Karte belasten (bei Fehler sofort Rollback)
        if (paymentPlan.cardAmountToCharge > 0 && paymentPlan.card) {
            const charge = await chargePartnerCardOffSession({
                card: paymentPlan.card,
                amountEur: paymentPlan.cardAmountToCharge,
                description: `Kammerjäger Structon Lead #${lead.id} (${lead.schaedling || 'Auftrag'}, PLZ ${lead.plz})`,
                receiptEmail: master.email || user.email,
                metadata: {
                    type: 'lead_accept',
                    lead_id: String(lead.id),
                    master_id: String(master.id),
                    lead_price_eur: String(paymentPlan.totalEur),
                    credits_used_eur: String(paymentPlan.creditsToUse),
                },
                idempotencyKey: `lead-accept-${lead.id}-m${master.id}-${claimedLead.accepted_at}`,
            });

            if (!charge.success) {
                // Rollback: Lead wieder freigeben, da Kartenzahlung fehlgeschlagen ist
                await supabase
                    .from('leads')
                    .update({
                        status: originalStatus,
                        master_id: originalMasterId,
                        accepted_at: null,
                    })
                    .eq('id', leadId)
                    .eq('master_id', master.id)
                    .eq('status', 'angenommen');

                return NextResponse.json(
                    { error: charge.error, code: charge.errorCode },
                    { status: 402 }
                );
            }
        }

        // Genutztes Plattform-Guthaben abbuchen
        if (paymentPlan.creditsToUse > 0) {
            const newCredits = Math.round(((Number(master.credits) || 0) - paymentPlan.creditsToUse) * 100) / 100;
            await supabase
                .from('masters')
                .update({ credits: newCredits })
                .eq('id', master.id);
        }

        // E-Mail an den Kunden (10 Minuten Verzögerung für Stornomöglichkeit)
        const emailResult = await sendClientStatusUpdate(claimedLead, master.name || undefined, 10);

        if (emailResult?.success && emailResult.data?.id) {
            await supabase
                .from('leads')
                .update({ client_notif_email_id: emailResult.data.id })
                .eq('id', leadId);
        }

        // E-Mail an den Partner mit Abschluss-Link
        if (master.email) {
            await sendCompletionLinkEmail(master.email, master.name || 'Partner', claimedLead);
        }

        return NextResponse.json({
            success: true,
            status: 'angenommen',
            payment: {
                totalEur: paymentPlan.totalEur,
                creditsDeducted: paymentPlan.creditsToUse,
                cardCharged: paymentPlan.cardAmountToCharge,
                cardLast4: paymentPlan.card?.last4 || null,
                cardBrand: paymentPlan.card?.brand || null,
            },
        });
    } catch (err) {
        console.error('[leads/accept] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
