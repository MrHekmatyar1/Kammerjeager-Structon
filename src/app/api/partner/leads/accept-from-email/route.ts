import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendClientStatusUpdate, sendCompletionLinkEmail } from '@/lib/email/resend';
import { getLeadPricing } from '@/lib/pricing';
import { isB2BLead, isMasterInArea } from '@/lib/partnerMatching';
import { verifyEmailAcceptToken } from '@/lib/security';
import {
    chargePartnerCardOffSession,
    planPartnerPayment,
} from '@/lib/stripe/partnerBilling';

// One-click accept from partner email (HMAC-signed token + atomic first-come, first-served claim)
const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const leadId = searchParams.get('lead_id');
        const masterId = searchParams.get('master_id');
        const token = searchParams.get('token');

        if (!leadId || !masterId || !token) {
            return new NextResponse('Ungültiger oder abgelaufener Link.', { status: 403 });
        }

        // Verify HMAC signature so nobody can forge lead_id/master_id parameters
        if (!verifyEmailAcceptToken(leadId, masterId, token)) {
            return new NextResponse('Ungültiger Bestätigungs-Token.', { status: 403 });
        }

        const supabase = supabaseAdmin();

        const { data: master } = await supabase
            .from('masters')
            .select('id, user_id, name, firma, email, credits, billing_model, plz_bereiche, is_active')
            .eq('id', masterId)
            .maybeSingle();

        if (!master || master.is_active !== true) {
            return NextResponse.redirect(new URL('/dashboard', req.url));
        }

        const { data: lead, error: fetchError } = await supabase
            .from('leads')
            .select('*')
            .eq('id', leadId)
            .maybeSingle();

        if (fetchError || !lead) {
            return new NextResponse('Auftrag nicht gefunden.', { status: 404 });
        }

        // Already taken by another partner or no longer open
        if (!['neu', 'unassigned'].includes(lead.status) || (lead.master_id !== null && String(lead.master_id) !== String(master.id))) {
            return NextResponse.redirect(new URL('/dashboard?taken=true', req.url));
        }

        if (lead.master_id === null && (isB2BLead(lead) || !isMasterInArea(master.plz_bereiche, lead.plz))) {
            return NextResponse.redirect(new URL('/dashboard', req.url));
        }

        const pricing = getLeadPricing(
            lead.schaedling,
            master.billing_model || 'pay_per_lead',
            lead.billing_override_type,
            lead.billing_override_value
        );
        const deductAmount = pricing.type === 'fixed' ? pricing.numericValue : 0;

        const paymentPlan = await planPartnerPayment(supabase, master, deductAmount);
        if (!paymentPlan.canPay) {
            return NextResponse.redirect(new URL('/dashboard/billing?error=insufficient_funds', req.url));
        }

        const originalStatus = lead.status;
        const originalMasterId = lead.master_id;

        // Atomic claim: only the first click wins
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
            console.error('[accept-from-email] Update error:', updateError);
            return new NextResponse('Fehler beim Aktualisieren.', { status: 500 });
        }

        if (!claimedLead) {
            return NextResponse.redirect(new URL('/dashboard?taken=true', req.url));
        }

        // Charge saved card after winning atomic claim (rollback lead on decline)
        if (paymentPlan.cardAmountToCharge > 0 && paymentPlan.card) {
            const charge = await chargePartnerCardOffSession({
                card: paymentPlan.card,
                amountEur: paymentPlan.cardAmountToCharge,
                description: `Kammerjäger Structon Lead #${lead.id} (${lead.schaedling || 'Auftrag'}, PLZ ${lead.plz})`,
                receiptEmail: master.email || undefined,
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

                const reason = encodeURIComponent(charge.errorCode || 'card_declined');
                return NextResponse.redirect(new URL(`/dashboard/billing?error=card_failed&reason=${reason}`, req.url));
            }
        }

        if (paymentPlan.creditsToUse > 0) {
            const newCredits = Math.round(((Number(master.credits) || 0) - paymentPlan.creditsToUse) * 100) / 100;
            await supabase
                .from('masters')
                .update({ credits: newCredits })
                .eq('id', master.id);
        }

        const emailResult = await sendClientStatusUpdate(claimedLead, master.name || undefined, 10);

        if (emailResult?.success && emailResult.data?.id) {
            await supabase
                .from('leads')
                .update({ client_notif_email_id: emailResult.data.id })
                .eq('id', leadId);
        }

        if (master.email) {
            await sendCompletionLinkEmail(master.email, master.name || 'Partner', claimedLead);
        }

        return NextResponse.redirect(new URL('/dashboard/orders?accepted=true', req.url));
    } catch (err) {
        console.error('[leads/accept-from-email] Error:', err);
        return new NextResponse('Server-Fehler.', { status: 500 });
    }
}
