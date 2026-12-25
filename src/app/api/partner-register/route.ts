import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { PARTNER_DOCS_BUCKET, PARTNER_DOC_TYPES } from '@/lib/partnerDocs';
import { notifyAdminTelegram, escapeTelegramHtml as esc } from '@/lib/telegram';
import { SITE } from '@/lib/site.config';

// Initialize Supabase — add your keys to .env.local:
// NEXT_PUBLIC_SUPABASE_URL=...
// SUPABASE_SERVICE_ROLE_KEY=...
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const {
            typ,          // 'schaedlingsbekaempfer' | 'kooperation'
            name,
            email,
            telefon,
            firma,
            plz,
            anmerkung,
            datenschutz,  // boolean
            dokumente_ordner, // storage folder with the uploaded verification documents
        } = body;

        // Validation
        if (!name || !email || !telefon || !typ || !datenschutz) {
            return NextResponse.json(
                { error: 'Pflichtfelder fehlen.' },
                { status: 400 }
            );
        }

        // Email format check
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Ungültige E-Mail-Adresse.' },
                { status: 400 }
            );
        }

        const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

        // Pest controllers must upload Gewerbeanmeldung, Sachkundenachweis and Haftpflicht.
        // Verify that all three files really arrived in storage.
        let docsNote: string | null = null;
        if (typ === 'schaedlingsbekaempfer' && supabase) {
            if (typeof dokumente_ordner !== 'string' || !UUID_RE.test(dokumente_ordner)) {
                return NextResponse.json(
                    { error: 'Bitte laden Sie alle drei Nachweise hoch.' },
                    { status: 400 }
                );
            }
            const { data: stored, error: listError } = await supabase.storage
                .from(PARTNER_DOCS_BUCKET)
                .list(dokumente_ordner);

            const names = (stored || []).map(f => f.name);
            const missing = PARTNER_DOC_TYPES.filter(d => !names.some(n => n.startsWith(`${d.key}.`)));

            if (listError || missing.length > 0) {
                return NextResponse.json(
                    { error: `Folgende Nachweise fehlen: ${missing.map(m => m.label).join(', ') || 'alle'}.` },
                    { status: 400 }
                );
            }
            docsNote = `[Dokumente: ${dokumente_ordner}]`;
        }

        // Combine metadata safely into note text
        const extraNotes = [
            docsNote,
            anmerkung?.trim() || null
        ].filter(Boolean).join(' ');

        // If Supabase is configured — save to DB
        if (supabase) {
            const { error: dbError } = await supabase
                .from('partner_anfragen')
                .insert([{
                    typ,
                    name: name.trim(),
                    email: email.trim().toLowerCase(),
                    telefon: telefon.trim(),
                    firma: firma?.trim() || null,
                    plz: plz?.trim() || null,
                    anmerkung: extraNotes || null,
                    erstellt_am: new Date().toISOString(),
                    status: 'neu',
                }]);

            if (dbError) {
                console.error('[partner-register] Supabase error:', dbError);
                // Save to fallback JSON file if Supabase fails
                await saveFallback(body);
            }

            // Tell the admin that documents are waiting for manual review
            await notifyAdminTelegram(
                (typ === 'schaedlingsbekaempfer'
                    ? `<b>Neue Partner-Anfrage – Nachweise prüfen</b>\n\n`
                    : `<b>Neue Kooperationsanfrage</b>\n\n`) +
                `<b>Name:</b> ${esc(name)}\n` +
                (firma ? `<b>Firma:</b> ${esc(firma)}\n` : '') +
                `<b>E-Mail:</b> ${esc(email)}\n` +
                `<b>Telefon:</b> ${esc(telefon)}\n` +
                (plz ? `<b>PLZ:</b> ${esc(plz)}\n` : '') +
                (docsNote ? `<b>Nachweise:</b> Gewerbeanmeldung, Sachkundenachweis, Haftpflicht hochgeladen\n` : '') +
                `\n<a href="${SITE.url}/admin/partner">Jetzt prüfen</a>`
            );
        } else {
            // No Supabase — save to fallback JSON file locally
            await saveFallback(body);
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error('[partner-register] Error:', err);
        return NextResponse.json(
            { error: 'Server-Fehler. Bitte versuchen Sie es später erneut.' },
            { status: 500 }
        );
    }
}

// Fallback: save to a local JSON file
async function saveFallback(data: Record<string, unknown>) {
    const { readFileSync, writeFileSync, mkdirSync, existsSync } = await import('fs');
    const { join } = await import('path');

    const dir = join(process.cwd(), 'data');
    const file = join(dir, 'partner_anfragen.json');

    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

    let entries: unknown[] = [];
    if (existsSync(file)) {
        try { entries = JSON.parse(readFileSync(file, 'utf8')); } catch { entries = []; }
    }

    entries.push({ ...data, erstellt_am: new Date().toISOString(), status: 'neu' });
    writeFileSync(file, JSON.stringify(entries, null, 2), 'utf8');
}
