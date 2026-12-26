import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe/server';
import { finalizeCardSetupSession } from '@/lib/stripe/partnerBilling';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// In-memory replay guard for same-instance duplicate Stripe deliveries
const processedEventIds = new Set<string>();

export async function POST(req: NextRequest) {
    const payload = await req.text();
    const sig = req.headers.get('stripe-signature');
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
        return NextResponse.json({ error: 'Missing stripe signature or secret' }, { status: 400 });
    }

    let event;
    try {
        event = stripe.webhooks.constructEvent(payload, sig, webhookSecret);
    } catch (err: any) {
        console.error('[stripe/webhook] Signature error:', err.message);
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    if (processedEventIds.has(event.id)) {
        return NextResponse.json({ received: true, duplicate: true });
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as any;

        // 1. Saved card setup (Stripe Checkout mode: 'setup')
        if (session.mode === 'setup') {
            try {
                const supabase = supabaseAdmin();
                await finalizeCardSetupSession(supabase, session.id);
                processedEventIds.add(event.id);
                if (processedEventIds.size > 2000) processedEventIds.clear();
                console.log(`[stripe/webhook] Saved default payment method from setup session ${session.id}`);
                return NextResponse.json({ received: true, setup: true });
            } catch (err: any) {
                console.error('[stripe/webhook] Card setup finalization failed:', err?.message || err);
                return NextResponse.json({ error: 'Setup finalization failed' }, { status: 500 });
            }
        }

        // 2. Prepaid credits top-up (Stripe Checkout mode: 'payment')
        // Only credit if Stripe actually confirmed payment
        if (session.payment_status !== 'paid') {
            return NextResponse.json({ received: true, skipped: 'unpaid' });
        }

        const masterId = session.client_reference_id || session.metadata?.master_id;
        // Derive credits from Stripe's verified amount_total (in cents), falling back to metadata
        const amountFromStripe = typeof session.amount_total === 'number'
            ? Math.round(session.amount_total / 100)
            : parseInt(session.metadata?.credits_added || '0', 10);

        if (masterId && Number.isFinite(amountFromStripe) && amountFromStripe > 0) {
            const supabase = supabaseAdmin();

            const { data: master } = await supabase
                .from('masters')
                .select('credits')
                .eq('id', masterId)
                .single();

            if (!master) {
                console.error('[stripe/webhook] Master not found:', masterId);
                return NextResponse.json({ error: 'Master not found' }, { status: 404 });
            }

            const newCredits = (master.credits || 0) + amountFromStripe;

            const { error } = await supabase
                .from('masters')
                .update({ credits: newCredits })
                .eq('id', masterId);

            if (error) {
                console.error('[stripe/webhook] Error updating credits:', error);
                return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
            }

            processedEventIds.add(event.id);
            if (processedEventIds.size > 2000) processedEventIds.clear();
            console.log(`[stripe/webhook] Successfully added ${amountFromStripe} credits to Master ${masterId}`);
        } else {
            console.error('[stripe/webhook] Missing masterId or amount in session');
        }
    }

    return NextResponse.json({ received: true });
}
