import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function GET(_req: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user || !user.email) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        // Query strictly scoped to the verified user's e-mail (uses service client because RLS denies direct authenticated reads)
        const { data: leads, error } = await supabaseAdmin
            .from('leads')
            .select(`
                id, plz, name, firma, telefon, email, strasse, hausnummer, etage,
                kunde_typ, objekt_typ, flaeche, schaedling, raeume, befall,
                zugang, zugang_beschreibung, status, created_at, accepted_at,
                completed_at, termin_time, master_id,
                masters (
                    firma,
                    name,
                    telefon:phone
                )
            `)
            .ilike('email', user.email.trim())
            .order('created_at', { ascending: false });

        if (error) {
            console.error('[kunden/leads] DB Error:', error);
            throw error;
        }

        return NextResponse.json({ leads: leads || [] });
    } catch (err) {
        console.error('[kunden/leads] Server Error:', err);
        return NextResponse.json({ error: 'Fehler beim Laden der Aufträge.' }, { status: 500 });
    }
}
