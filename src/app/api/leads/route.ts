// POST /api/leads — speichert Lead und benachrichtigt ALLE passenden Partner im Umkreis
// First-come, first-served: wer den Auftrag zuerst annimmt, erhält ihn.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendAdminNotification, sendCustomerConfirmation } from '@/lib/email/resend';
import { findMatchingPartners, isB2BLead, notifyMatchingPartners, type MatchableMaster } from '@/lib/partnerMatching';
import { escapeTelegramHtml as esc, notifyAdminTelegram } from '@/lib/telegram';
import { checkRateLimit, cleanText, getClientIp } from '@/lib/security';
import { SITE } from '@/lib/site.config';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req);
        if (!checkRateLimit(`leads:${ip}`, 8, 10 * 60 * 1000)) {
            return NextResponse.json(
                { error: 'Zu viele Anfragen. Bitte versuchen Sie es in einigen Minuten erneut.' },
                { status: 429 }
            );
        }

        const body = await req.json();

        // Silent honeypot trap for automated spam bots
        if (body?.website || body?.hp_field) {
            return NextResponse.json({ success: true });
        }

        const {
            plz, name, firma, telefon, email, schaedling, raeume, befall, zugang, zugangInfo,
            strasse, hausnummer, etage, kundeTyp, objektTyp, flaeche
        } = body;

        if (!name || !telefon || !email || !plz) {
            return NextResponse.json({ error: 'Pflichtfelder fehlen.' }, { status: 400 });
        }

        const emailClean = cleanText(email, 200).toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailClean)) {
            return NextResponse.json({ error: 'Ungültige E-Mail-Adresse.' }, { status: 400 });
        }

        const entry: Record<string, unknown> = {
            plz: cleanText(plz, 20),
            name: cleanText(name, 150),
            firma: cleanText(firma, 200) || null,
            telefon: cleanText(telefon, 50),
            email: emailClean,
            strasse: cleanText(strasse, 150) || null,
            hausnummer: cleanText(hausnummer, 20) || null,
            etage: cleanText(etage, 30) || null,
            kunde_typ: cleanText(kundeTyp, 60) || null,
            objekt_typ: cleanText(objektTyp, 100) || null,
            flaeche: cleanText(flaeche, 50) || null,
            schaedling: cleanText(schaedling, 150) || null,
            raeume: cleanText(raeume, 30) || null,
            befall: cleanText(befall, 60) || null,
            zugang: cleanText(zugang, 60) || null,
            zugang_beschreibung: cleanText(zugangInfo, 1500) || null,
            created_at: new Date().toISOString(),
            status: 'neu',
            master_id: null,
        };

        const isB2B = isB2BLead({ kunde_typ: entry.kunde_typ as string | null });
        let matchingMasters: MatchableMaster[] = [];

        if (supabaseUrl && supabaseKey) {
            const supabase = createClient(supabaseUrl, supabaseKey);

            // 1. Alle aktiven Partner im Umkreis finden (B2B geht direkt an Admin)
            if (!isB2B) {
                matchingMasters = await findMatchingPartners(supabase, {
                    plz: entry.plz as string,
                    schaedling: entry.schaedling as string | null,
                    kunde_typ: entry.kunde_typ as string | null,
                });
            }

            // Lead bleibt offen (master_id = null), bis ein Partner ihn zuerst annimmt
            entry.master_id = null;
            entry.status = isB2B ? 'neu' : (matchingMasters.length > 0 ? 'neu' : 'unassigned');

            // 2. Lead speichern und erzeugte ID abrufen
            const { data: insertedLead, error: dbError } = await supabase
                .from('leads')
                .insert([entry])
                .select('*')
                .single();

            if (dbError || !insertedLead) {
                console.error('[leads] Supabase error:', dbError);
                await saveFallback(entry);
            } else {
                entry.id = insertedLead.id;

                // 3. Alle passenden Partner im Umkreis gleichzeitig benachrichtigen
                if (!isB2B && matchingMasters.length > 0) {
                    await notifyMatchingPartners(matchingMasters, insertedLead);
                } else if (!isB2B) {
                    console.warn(`[leads] No partner found for PLZ ${entry.plz} — lead is UNASSIGNED`);
                }
            }
        } else {
            try {
                await saveFallback(entry);
            } catch (fsErr) {
                console.error('[leads] Fallback save failed:', fsErr);
            }
        }

        // Admin Telegram Notification (ALWAYS run)
        const statusLabel = isB2B
            ? 'Direkt Admin (Gewerbe)'
            : (matchingMasters.length > 0
                ? `Offen für ${matchingMasters.length} Partner im Umkreis`
                : 'UNASSIGNED (kein Partner im Umkreis)');

        const tgMessage = isB2B
            ? `<b>Neue Gewerbe-Anfrage!</b>\n\n` +
              `<b>Unternehmen:</b> ${esc(entry.firma || 'Nicht angegeben')}\n` +
              `<b>Ansprechpartner:</b> ${esc(entry.name)}\n` +
              `<b>Telefon:</b> <a href="tel:${esc(entry.telefon)}">${esc(entry.telefon)}</a>\n` +
              `<b>E-Mail:</b> ${esc(entry.email)}\n` +
              `<b>PLZ:</b> ${esc(entry.plz)}\n` +
              (entry.objekt_typ ? `<b>Branche:</b> ${esc(entry.objekt_typ)}\n` : '') +
              `<b>Schädling / Bedarf:</b> ${esc(entry.schaedling || 'Gewerblicher Schädlingsschutz')}\n` +
              (entry.zugang_beschreibung ? `<b>Nachricht:</b>\n${esc(entry.zugang_beschreibung)}\n\n` : '\n') +
              `<b>Status:</b> ${esc(statusLabel)}\n\n` +
              `<a href="${SITE.url}/admin">Admin Dashboard öffnen</a>`
            : `<b>Neuer Lead eingegangen!</b>\n\n` +
              `<b>Name:</b> ${esc(entry.name)}\n` +
              (entry.firma ? `<b>Firma:</b> ${esc(entry.firma)}\n` : '') +
              `<b>Telefon:</b> <a href="tel:${esc(entry.telefon)}">${esc(entry.telefon)}</a>\n` +
              `<b>E-Mail:</b> ${esc(entry.email)}\n` +
              `<b>PLZ:</b> ${esc(entry.plz)}\n` +
              `<b>Schädling:</b> ${esc(entry.schaedling || 'Nicht angegeben')}\n` +
              `<b>Kundentyp:</b> ${esc(entry.kunde_typ || '-')}\n` +
              (entry.objekt_typ ? `<b>Objekt:</b> ${esc(entry.objekt_typ)}\n` : '') +
              (entry.zugang_beschreibung ? `<b>Details:</b> ${esc(entry.zugang_beschreibung)}\n` : '') +
              `<b>Status:</b> ${esc(statusLabel)}\n\n` +
              `<a href="${SITE.url}/admin">Admin Dashboard öffnen</a>`;

        await notifyAdminTelegram(tgMessage);

        // Email Admin + Bestätigung an den Kunden
        await Promise.allSettled([
            sendAdminNotification(entry),
            sendCustomerConfirmation(entry),
        ]);

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error('[leads] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler. Bitte versuchen Sie es später erneut.' }, { status: 500 });
    }
}

async function saveFallback(data: Record<string, unknown>) {
    const { readFileSync, writeFileSync, mkdirSync, existsSync } = await import('fs');
    const { join } = await import('path');

    const dir = join(process.cwd(), 'data');
    const file = join(dir, 'leads.json');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

    let entries: unknown[] = [];
    if (existsSync(file)) {
        try { entries = JSON.parse(readFileSync(file, 'utf8')); } catch { entries = []; }
    }
    entries.push(data);
    writeFileSync(file, JSON.stringify(entries, null, 2), 'utf8');
}
