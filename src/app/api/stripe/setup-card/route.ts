import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { stripe } from '@/lib/stripe/server';
import { getOrCreateStripeCustomer } from '@/lib/stripe/partnerBilling';
import { findMasterForUser } from '@/lib/security';
import { SITE } from '@/lib/site.config';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST() {
    try {
        if (!process.env.STRIPE_SECRET_KEY) {
            return NextResponse.json({ error: 'Stripe ist derzeit nicht konfiguriert.' }, { status: 503 });
        }

        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const supabase = supabaseAdmin();
        const { data: master } = await findMasterForUser(supabase, user, 'id, user_id, email, name, firma');

        if (!master) {
            return NextResponse.json({ error: 'Partner-Profil nicht gefunden.' }, { status: 404 });
        }

        const customer = await getOrCreateStripeCustomer(supabase, master, user);

        // Never trust the client Host header in production
        const origin = process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : SITE.url;

        const session = await stripe.checkout.sessions.create({
            mode: 'setup',
            payment_method_types: ['card'],
            customer: customer.id,
            currency: 'eur',
            locale: 'de',
            setup_intent_data: {
                metadata: {
                    master_id: String(master.id),
                    user_id: user.id,
                },
            },
            metadata: {
                purpose: 'partner_card_setup',
                master_id: String(master.id),
                user_id: user.id,
            },
            success_url: `${origin}/dashboard/billing?card_setup=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/dashboard/billing?card_setup=canceled`,
        });

        return NextResponse.json({ url: session.url });
    } catch (err: any) {
        console.error('[stripe/setup-card] Error:', err);
        return NextResponse.json(
            { error: 'Karten-Einrichtung konnte nicht gestartet werden.' },
            { status: 500 }
        );
    }
}

