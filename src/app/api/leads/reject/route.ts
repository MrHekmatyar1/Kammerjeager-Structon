// POST /api/leads/reject — Partner lehnt einen offenen oder angenommenen Lead ab
// - Bei offenem Pool-Lead: wird nur für diesen Partner ausgeblendet (bleibt für andere im Umkreis offen)
// - Bei bereits angenommenem / direkt zugewiesenem Lead: wird zurück in den Pool gegeben und übrige Partner werden benachrichtigt

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { cancelScheduledEmail } from '@/lib/email/resend';
import { getLeadPricing } from '@/lib/pricing';
import {
    findMatchingPartners,
    isB2BLead,
    isMasterInArea,
    masterRejectionKey,
    notifyMatchingPartners,
} from '@/lib/partnerMatching';
import { escapeTelegramHtml as esc, notifyAdminTelegram } from '@/lib/telegram';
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
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const { leadId, reason } = await req.json();
        if (!leadId) {
            return NextResponse.json({ error: 'Lead-ID fehlt.' }, { status: 400 });
        }

        const supabase = supabaseAdmin();

        const { data: currentMaster } = await supabase
            .from('masters')
            .select('id, user_id, name, email, billing_model, plz_bereiche, pests_handled, is_active')
            .or(`email.eq.${user.email},user_id.eq.${user.id}`)
            .single();

        if (!currentMaster) {
            return NextResponse.json({ error: 'Kein Partner-Profil gefunden.' }, { status: 403 });
        }

        const { data: lead, error: fetchError } = await supabase
            .from('leads')
            .select('*')
            .eq('id', leadId)
            .maybeSingle();

        if (fetchError || !lead) {
            return NextResponse.json({ error: 'Lead nicht gefunden.' }, { status: 404 });
        }

        const isPoolLead = lead.master_id === null;
        const isOwnLead = lead.master_id === currentMaster.id;

        if (!isOwnLead && !(isPoolLead && ['neu', 'unassigned'].includes(lead.status) && !isB2BLead(lead) && isMasterInArea(currentMaster.plz_bereiche, lead.plz))) {
            return NextResponse.json({ error: 'Lead nicht gefunden.' }, { status: 404 });
        }

        if (!['neu', 'unassigned', 'angenommen'].includes(lead.status)) {
            return NextResponse.json({ error: `Lead kann nicht abgelehnt werden (Status: ${lead.status})` }, { status: 409 });
        }

        // Diesen Partner in rejected_by eintragen (UUID-Format passend zur DB-Spalte uuid[])
        const rejectionUuid = masterRejectionKey(currentMaster.id);
        const existingRejected: string[] = Array.isArray(lead.rejected_by) ? lead.rejected_by : [];
        const rejectedBy = existingRejected.includes(rejectionUuid)
            ? existingRejected
            : [...existingRejected, rejectionUuid];

        // Übrige passende Partner im Umkreis prüfen
        const remainingMasters = await findMatchingPartners(supabase, {
            ...lead,
            rejected_by: rejectedBy,
        });

        const newStatus = remainingMasters.length > 0 ? 'neu' : 'unassigned';

        const updatePayload: Record<string, unknown> = {
            status: newStatus,
            master_id: null,
            rejected_by: rejectedBy,
            rejection_reason: reason || null,
            rejected_at: new Date().toISOString(),
        };

        // Wenn ein bereits angenommener Auftrag storniert wird:
        // Fixgebühr zurückerstatten und geplante Kunden-Mail abbrechen
        if (isOwnLead && lead.status === 'angenommen') {
            updatePayload.accepted_at = null;

            const pricing = getLeadPricing(
                lead.schaedling,
                currentMaster.billing_model || 'pay_per_lead',
                lead.billing_override_type,
                lead.billing_override_value
            );
            const refundAmount = pricing.type === 'fixed' ? pricing.numericValue : 0;

            if (refundAmount > 0) {
                const { data: currentMasterData } = await supabase
                    .from('masters')
                    .select('credits')
                    .eq('id', currentMaster.id)
                    .single();

                if (currentMasterData) {
                    await supabase
                        .from('masters')
                        .update({ credits: (currentMasterData.credits || 0) + refundAmount })
                        .eq('id', currentMaster.id);
                }
            }

            if (lead.client_notif_email_id) {
                await cancelScheduledEmail(lead.client_notif_email_id);
                updatePayload.client_notif_email_id = null;
            }
        }

        // Bei Pool-Lead nur updaten, solange niemand ihn inzwischen angenommen hat
        let updateQuery = supabase
            .from('leads')
            .update(updatePayload)
            .eq('id', leadId);

        if (isPoolLead) {
            updateQuery = updateQuery.is('master_id', null);
        } else {
            updateQuery = updateQuery.eq('master_id', currentMaster.id);
        }

        const { error: updateError } = await updateQuery;

        if (updateError) {
            console.error('[reject] Update error:', updateError);
            return NextResponse.json({ error: 'Fehler beim Aktualisieren.' }, { status: 500 });
        }

        // Wenn der Lead vorher fest bei diesem Partner lag, jetzt alle übrigen Partner im Umkreis informieren
        if (isOwnLead && remainingMasters.length > 0) {
            await notifyMatchingPartners(remainingMasters, lead, { reopened: true });
        }

        // Wenn kein einziger Partner im Umkreis mehr übrig ist: Admin per Telegram informieren
        if (remainingMasters.length === 0) {
            console.warn(`[leads/reject] Lead ${leadId} PLZ=${lead.plz} ist nun UNASSIGNED`);
            await notifyAdminTelegram(
                `<b>Lead ohne Partner (alle abgelehnt)</b>\n\n` +
                `<b>Lead #${esc(leadId)}</b> · PLZ ${esc(lead.plz)}\n` +
                `<b>Schädling:</b> ${esc(lead.schaedling || '-')}\n` +
                (reason ? `<b>Letzter Grund:</b> ${esc(reason)}\n` : '') +
                `\n<a href="${SITE.url}/admin">Im Admin Dashboard zuweisen</a>`
            );
        }

        return NextResponse.json({
            success: true,
            remainingPartners: remainingMasters.length,
            newStatus,
        });
    } catch (err) {
        console.error('[leads/reject] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
