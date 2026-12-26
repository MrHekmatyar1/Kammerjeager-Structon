import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { isPartnerVerified, flagUserVerified } from '@/lib/partnerVerification';
import { notifyAdminTelegram, escapeTelegramHtml as esc } from '@/lib/telegram';
import { findMasterForUser } from '@/lib/security';
import { SITE } from '@/lib/site.config';

const supabaseAdmin = () => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const supabase = supabaseAdmin();
        const { data: master, error } = await findMasterForUser(supabase, user, '*');

        if (error) {
            console.error('[partner/settings GET] Error:', error);
            return NextResponse.json({ error: 'Datenbankfehler.' }, { status: 500 });
        }

        // Active masters were admitted by the admin -> treat as verified (and remember it),
        // so that they can pause/resume themselves later.
        let verified = await isPartnerVerified(user);
        if (master && !verified && master.is_active === true) {
            await flagUserVerified(user.id, true);
            verified = true;
        }

        return NextResponse.json({
            master: master || {},
            verified,
            whatsapp: user.user_metadata?.whatsapp || '',
        });
    } catch (err) {
        console.error('[partner/settings GET] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const serverClient = await createServerClient();
        const { data: { user } } = await serverClient.auth.getUser();
        if (!user) {
            return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
        }

        const body = await req.json();
        const { 
            firma, name, telefon, service_plz, billing_model,
            is_active, telegram_chat_id, whatsapp, pests_handled 
        } = body;

        const supabase = supabaseAdmin();
        
        // Find master first
        const { data: master, error: lookupError } = await findMasterForUser(supabase, user, 'id, is_active');

        // Verification gate: partners only receive leads after the admin has checked their documents
        let verified = await isPartnerVerified(user);
        if (master && !verified && master.is_active === true) {
            await flagUserVerified(user.id, true); // grandfather already-active masters
            verified = true;
        }

        // Persist optional WhatsApp number in user_metadata (no extra DB column required)
        if (whatsapp !== undefined) {
            const cleanWa = typeof whatsapp === 'string' ? whatsapp.trim().slice(0, 50) : '';
            const existingMeta = user.user_metadata || {};
            await supabase.auth.admin.updateUserById(user.id, {
                user_metadata: { ...existingMeta, whatsapp: cleanWa },
            });
        }

        // Convert UI fields to DB columns
        let plzArray: string[] = [];
        if (service_plz) {
            plzArray = service_plz.split(',').map((s: string) => s.trim()).filter(Boolean);
        }

        if (!master) {
            // Create new master profile if it doesn't exist (first Google login)
            const { error: insertError } = await supabase
                .from('masters')
                .insert([{
                    user_id: user.id,
                    email: user.email,
                    name: name || user.user_metadata?.full_name || '',
                    firma: firma || '',
                    phone: telefon || '',
                    plz_bereiche: plzArray,
                    billing_model: billing_model || 'commission',
                    is_active: verified && is_active !== false, // inactive until verified by admin
                    telegram_chat_id: telegram_chat_id || '',
                    pests_handled: Array.isArray(pests_handled) ? pests_handled : []
                }]);
                
            if (insertError) {
                console.error('[partner/settings POST] Insert Error:', insertError);
                return NextResponse.json({ error: 'Fehler beim Erstellen des Profils: ' + insertError.message }, { status: 500 });
            }
            
            // Admin heads-up: a new partner account exists that still needs a document check
            if (!verified) {
                await notifyAdminTelegram(
                    `<b>Neuer Partner-Account – noch nicht freigeschaltet</b>\n\n` +
                    `<b>E-Mail:</b> ${esc(user.email)}\n` +
                    (name ? `<b>Name:</b> ${esc(name)}\n` : '') +
                    `\nNachweise noch prüfen bzw. anfordern.\n<a href="${SITE.url}/admin/partner">Partner-Prüfung öffnen</a>`
                );
            }

            return NextResponse.json({ success: true });
        }

        // Update existing settings
        const updateData: any = { user_id: user.id };
        if (firma !== undefined) updateData.firma = firma || '';
        if (name !== undefined) updateData.name = name || '';
        if (telefon !== undefined) updateData.phone = telefon || '';
        if (service_plz !== undefined) updateData.plz_bereiche = plzArray;
        if (billing_model !== undefined) updateData.billing_model = billing_model || 'commission';
        if (is_active !== undefined) {
            if (is_active !== false && !verified) {
                return NextResponse.json({ error: 'Ihr Konto wird noch geprüft. Sie können sich freischalten, sobald wir Ihre Nachweise geprüft haben.' }, { status: 403 });
            }
            updateData.is_active = is_active !== false;
        }
        if (telegram_chat_id !== undefined) updateData.telegram_chat_id = telegram_chat_id || '';
        if (pests_handled !== undefined) updateData.pests_handled = Array.isArray(pests_handled) ? pests_handled : [];

        const { error: updateError } = await supabase
            .from('masters')
            .update(updateData)
            .eq('id', master.id);

        if (updateError) {
            console.error('[partner/settings POST] Update Error:', updateError);
            
            // Helpful error if columns are missing
            if (updateError.message.includes('column') && updateError.message.includes('does not exist')) {
                return NextResponse.json({ 
                    error: `Datenbank-Fehler: Es fehlen Spalten in Supabase! Bitte erstellen Sie: "is_active" (boolean), "telegram_chat_id" (text), "pests_handled" (text) in der Tabelle "masters".`,
                    details: updateError.message
                }, { status: 400 });
            }

            return NextResponse.json({ error: 'Fehler beim Speichern der Daten.' }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error('[partner/settings POST] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler.' }, { status: 500 });
    }
}
