import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendTerminUpdateEmail } from '@/lib/email/resend';
import { cleanText } from '@/lib/security';

export async function PATCH(req: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user || !user.email) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const { leadId, name, telefon, termin_time } = await req.json();

        if (!leadId) {
            return NextResponse.json({ error: 'Lead ID fehlt.' }, { status: 400 });
        }

        // Verify that the lead belongs to the authenticated customer
        const { data: existingLead, error: leadError } = await supabaseAdmin
            .from('leads')
            .select('id, master_id')
            .eq('id', leadId)
            .ilike('email', user.email.trim())
            .maybeSingle();

        if (leadError || !existingLead) {
            return NextResponse.json({ error: 'Auftrag nicht gefunden oder kein Zugriff.' }, { status: 404 });
        }

        const updateData: Record<string, unknown> = {};
        if (name !== undefined) updateData.name = cleanText(name, 150);
        if (telefon !== undefined) updateData.telefon = cleanText(telefon, 50);
        if (termin_time !== undefined) {
            updateData.termin_time = termin_time ? cleanText(String(termin_time), 80) : null;
        }

        const { error: updateError } = await supabaseAdmin
            .from('leads')
            .update(updateData)
            .eq('id', existingLead.id);

        if (updateError) {
            console.error('[kunden/leads/update] Update error:', updateError);
            return NextResponse.json({ error: 'Fehler beim Speichern der Daten.' }, { status: 500 });
        }

        if (existingLead.master_id) {
            const { data: master } = await supabaseAdmin
                .from('masters')
                .select('email, name')
                .eq('id', existingLead.master_id)
                .maybeSingle();

            if (master && master.email) {
                const { data: updatedLead } = await supabaseAdmin
                    .from('leads')
                    .select('*')
                    .eq('id', existingLead.id)
                    .maybeSingle();

                if (updatedLead) {
                    await sendTerminUpdateEmail(master.email, master.name || 'Partner', updatedLead);
                }
            }
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error('[kunden/leads/update] Server Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
