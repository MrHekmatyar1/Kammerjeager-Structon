// GET /api/partner/leads?status=neu,angenommen — Leads des Partners + offene Leads im Umkreis
// PATCH /api/partner/leads — Status eines angenommenen Leads aktualisieren

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { isMasterEligibleForLead } from '@/lib/partnerMatching';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function redactUnacceptedLead(lead: any) {
    if (lead.status !== 'neu' && lead.status !== 'unassigned') return lead;
    const { name, firma, telefon, email, strasse, hausnummer, etage, ...safe } = lead;
    return safe;
}

// ─── GET: Liste der Leads für den Partner ──────────────────────────────────
export async function GET(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const supabase = supabaseAdmin();

        const { data: master, error: masterError } = await supabase
            .from('masters')
            .select('id, user_id, name, email, billing_model, plz_bereiche, pests_handled, is_active')
            .or(`email.eq.${user.email},user_id.eq.${user.id}`)
            .maybeSingle();

        if (masterError) {
            console.error('[partner/leads] Master lookup error:', masterError);
            return NextResponse.json({ error: 'Fehler beim Laden.' }, { status: 500 });
        }

        if (!master) {
            return NextResponse.json({ leads: [], master: null });
        }

        const { searchParams } = new URL(req.url);
        const statusParam = searchParams.get('status');
        const statuses = statusParam
            ? statusParam.split(',').map(s => s.trim()).filter(Boolean)
            : ['neu', 'angenommen', 'in_arbeit', 'abgeschlossen', 'storniert'];

        // 1. Direkt diesem Partner zugewiesene / bereits angenommene Leads
        const { data: ownLeads, error: ownError } = await supabase
            .from('leads')
            .select('*')
            .eq('master_id', master.id)
            .in('status', statuses)
            .order('created_at', { ascending: false });

        if (ownError) {
            console.error('[partner/leads] Own leads fetch error:', ownError);
            return NextResponse.json({ error: 'Fehler beim Laden der Leads.' }, { status: 500 });
        }

        // 2. Offene Pool-Leads im Umkreis (nur für aktive Partner, wenn 'neu' oder 'unassigned' angefragt)
        const wantsOpenPool = statuses.includes('neu') || statuses.includes('unassigned');
        let openPoolLeads: any[] = [];

        if (wantsOpenPool && master.is_active === true) {
            const openStatuses = statuses.filter(s => s === 'neu' || s === 'unassigned');
            const { data: poolCandidates, error: poolError } = await supabase
                .from('leads')
                .select('*')
                .is('master_id', null)
                .in('status', openStatuses)
                .order('created_at', { ascending: false })
                .limit(200);

            if (poolError) {
                console.error('[partner/leads] Open pool fetch error:', poolError);
                return NextResponse.json({ error: 'Fehler beim Laden der Leads.' }, { status: 500 });
            }

            openPoolLeads = (poolCandidates || []).filter(lead => isMasterEligibleForLead(master, lead));
        }

        // Kombinieren, Duplikate entfernen, neueste zuerst, Kontaktdaten vor Annahme ausblenden
        const byId = new Map<number, any>();
        for (const l of [...(ownLeads || []), ...openPoolLeads]) {
            byId.set(l.id, redactUnacceptedLead(l));
        }

        const combined = Array.from(byId.values()).sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        return NextResponse.json({ leads: combined, master });
    } catch (err) {
        console.error('[partner/leads GET] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}

// ─── PATCH: Status eines angenommenen Leads aktualisieren ──────────────────
export async function PATCH(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const { leadId, status } = await req.json();
        const ALLOWED_STATUSES = ['angenommen', 'in_arbeit', 'kontaktiert', 'termin_vereinbart'];
        if (!leadId || !status || !ALLOWED_STATUSES.includes(status)) {
            return NextResponse.json({ error: 'Ungültige Parameter.' }, { status: 400 });
        }

        const supabase = supabaseAdmin();

        const { data: master } = await supabase
            .from('masters')
            .select('id')
            .or(`email.eq.${user.email},user_id.eq.${user.id}`)
            .single();

        if (!master) {
            return NextResponse.json({ error: 'Kein Partner-Profil.' }, { status: 403 });
        }

        const { error } = await supabase
            .from('leads')
            .update({ status })
            .eq('id', leadId)
            .eq('master_id', master.id);

        if (error) {
            return NextResponse.json({ error: 'Fehler beim Aktualisieren.' }, { status: 500 });
        }

        return NextResponse.json({ success: true, status });
    } catch (err) {
        console.error('[partner/leads PATCH] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
