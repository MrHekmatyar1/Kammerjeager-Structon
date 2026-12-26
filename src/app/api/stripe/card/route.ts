import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import {
    finalizeCardSetupSession,
    getPartnerCardInfo,
    removePartnerCard,
    setPartnerAutoCharge,
    type SavedCardInfo,
} from '@/lib/stripe/partnerBilling';
import { findMasterForUser } from '@/lib/security';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function toPublicCard(card: SavedCardInfo) {
    return {
        connected: card.connected,
        autoCharge: card.autoCharge,
        brand: card.brand,
        last4: card.last4,
        expMonth: card.expMonth,
        expYear: card.expYear,
    };
}

// GET /api/stripe/card — returns current saved card status
// Optional ?session_id=cs_... immediately finalizes a completed Stripe setup session on return
export async function GET(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const supabase = supabaseAdmin();
        const { data: master } = await findMasterForUser(supabase, user, 'id, user_id, email, name, firma');
        if (!master) {
            return NextResponse.json({
                card: { connected: false, autoCharge: false, brand: null, last4: null, expMonth: null, expYear: null },
            });
        }

        const { searchParams } = new URL(req.url);
        const sessionId = searchParams.get('session_id');

        if (sessionId && sessionId.startsWith('cs_')) {
            try {
                const card = await finalizeCardSetupSession(supabase, sessionId, {
                    expectedMasterId: master.id,
                });
                return NextResponse.json({ card: toPublicCard(card), synced: true });
            } catch (err: any) {
                console.error('[stripe/card GET] Session sync error:', err?.message || err);
                const fallback = await getPartnerCardInfo(supabase, master, user);
                return NextResponse.json({
                    card: toPublicCard(fallback),
                    synced: false,
                    syncError: err?.message || 'Karte konnte nicht sofort synchronisiert werden.',
                });
            }
        }

        const card = await getPartnerCardInfo(supabase, master, user);
        return NextResponse.json({ card: toPublicCard(card) });
    } catch (err) {
        console.error('[stripe/card GET] Error:', err);
        return NextResponse.json({ error: 'Kartendaten konnten nicht geladen werden.' }, { status: 500 });
    }
}

// PATCH /api/stripe/card — enable or pause automatic charging on the saved card
export async function PATCH(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const body = await req.json();
        if (typeof body?.autoCharge !== 'boolean') {
            return NextResponse.json({ error: 'Ungültiger Parameter.' }, { status: 400 });
        }

        const supabase = supabaseAdmin();
        const { data: master } = await findMasterForUser(supabase, user, 'id, user_id, email, name, firma');
        if (!master) {
            return NextResponse.json({ error: 'Partner-Profil nicht gefunden.' }, { status: 404 });
        }

        const card = await setPartnerAutoCharge(supabase, master, user, body.autoCharge);
        if (!card.connected) {
            return NextResponse.json({ error: 'Es ist derzeit keine Karte hinterlegt.' }, { status: 400 });
        }

        return NextResponse.json({ card: toPublicCard(card) });
    } catch (err) {
        console.error('[stripe/card PATCH] Error:', err);
        return NextResponse.json({ error: 'Einstellung konnte nicht gespeichert werden.' }, { status: 500 });
    }
}

// DELETE /api/stripe/card — detach saved card and disable automatic charging
export async function DELETE() {
    try {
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

        const card = await removePartnerCard(supabase, master, user);
        return NextResponse.json({ success: true, card: toPublicCard(card) });
    } catch (err) {
        console.error('[stripe/card DELETE] Error:', err);
        return NextResponse.json({ error: 'Karte konnte nicht entfernt werden.' }, { status: 500 });
    }
}

