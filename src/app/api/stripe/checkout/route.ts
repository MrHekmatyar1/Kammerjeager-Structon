import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe/server';
import { getOrCreateStripeCustomer } from '@/lib/stripe/partnerBilling';
import { createClient } from '@supabase/supabase-js';
import { findMasterForUser } from '@/lib/security';
import { SITE } from '@/lib/site.config';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 });
        }

        const body = await req.json();
        const amount = Number(body?.amount);

        if (!Number.isInteger(amount) || amount < 10 || amount > 5000) {
            return NextResponse.json({ error: 'Ungültiger Betrag (10 € – 5.000 €).' }, { status: 400 });
        }

        const supabase = supabaseAdmin();
        const { data: master } = await findMasterForUser(supabase, user, 'id, user_id, email, name, firma');

        if (!master) {
            return NextResponse.json({ error: 'Partner-Profil nicht gefunden' }, { status: 404 });
        }

        const customer = await getOrCreateStripeCustomer(supabase, master, user);

        // Never trust the client Host header in production
        const origin = process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : SITE.url;

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card', 'paypal'],
            locale: 'de',
            line_items: [
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: 'Kammerjäger Structon Guthaben',
                            description: `Aufladung von ${amount} € Guthaben für Leads`,
                        },
                        unit_amount: amount * 100,
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${origin}/dashboard/billing?success=true`,
            cancel_url: `${origin}/dashboard/billing?canceled=true`,
            customer: customer.id,
            client_reference_id: master.id.toString(),
            metadata: {
                master_id: master.id.toString(),
                credits_added: amount.toString(),
            },
        });

        return NextResponse.json({ url: session.url });
    } catch (err: any) {
        console.error('[stripe/checkout] Error:', err);
        return NextResponse.json({ error: 'Zahlung konnte nicht gestartet werden.' }, { status: 500 });
    }
}
