// Server-only helper: matches leads to ALL eligible active partners in the area
// First-come, first-served (broadcast) model.

import { isWithinRadius } from '@/lib/plzDistance';
import { sendPartnerLeadNotification } from '@/lib/email/resend';
import { sendTelegramMessage, escapeTelegramHtml as esc } from '@/lib/telegram';
import { SITE } from '@/lib/site.config';

export const LEAD_MATCH_RADIUS_KM = 4;

export interface MatchableMaster {
    id: number;
    user_id?: string | null;
    name?: string | null;
    email?: string | null;
    is_active?: boolean | null;
    plz_bereiche?: string[] | null;
    pests_handled?: string[] | null;
    telegram_chat_id?: string | null;
    billing_model?: string | null;
    credits?: number | null;
}

export interface MatchableLead {
    id?: number;
    plz?: string | null;
    schaedling?: string | null;
    kunde_typ?: string | null;
    objekt_typ?: string | null;
    befall?: string | null;
    raeume?: string | null;
    zugang?: string | null;
    zugang_beschreibung?: string | null;
    strasse?: string | null;
    hausnummer?: string | null;
    rejected_by?: string[] | null;
}

const KNOWN_PEST_STEMS: Record<string, string[]> = {
    wespen: ['wespe', 'wespen', 'hornisse'],
    mäuse: ['maus', 'mäuse', 'maeuse'],
    ratten: ['ratte', 'ratten'],
    bettwanzen: ['bettwanze', 'bettwanzen', 'wanze'],
    schaben: ['schabe', 'schaben', 'kakerlake', 'kakerlaken'],
    kakerlaken: ['schabe', 'schaben', 'kakerlake', 'kakerlaken'],
    ameisen: ['ameise', 'ameisen'],
    flöhe: ['floh', 'flöhe', 'floehe'],
    marder: ['marder'],
    tauben: ['taube', 'tauben'],
};

const ALL_KNOWN_STEMS = Array.from(new Set(Object.values(KNOWN_PEST_STEMS).flat()));

export function isB2BLead(lead: { kunde_typ?: string | null }): boolean {
    return (
        lead.kunde_typ === 'B2B' ||
        lead.kunde_typ === 'Firmenkunde' ||
        lead.kunde_typ === 'Öffentlicher Sektor'
    );
}

/**
 * Extracts all 5-digit German PLZ codes and 2–4 digit PLZ prefixes
 * from a master's plz_bereiche array (even if entries contain city names, tabs, or newlines).
 */
export function extractPlzTokens(plzBereiche: string[] | null | undefined): {
    codes: string[];
    prefixes: string[];
} {
    const codes = new Set<string>();
    const prefixes = new Set<string>();

    if (!Array.isArray(plzBereiche)) return { codes: [], prefixes: [] };

    for (const raw of plzBereiche) {
        if (typeof raw !== 'string') continue;
        const fiveDigitMatches = raw.match(/\b\d{5}\b/g);
        if (fiveDigitMatches) {
            for (const m of fiveDigitMatches) codes.add(m);
        }
        const parts = raw.split(/[\s,;]+/);
        for (const p of parts) {
            if (/^\d{2,4}$/.test(p)) prefixes.add(p);
        }
    }

    return { codes: Array.from(codes), prefixes: Array.from(prefixes) };
}

/**
 * Returns true if the lead PLZ matches any of the master's PLZ codes (exact or within maxKm)
 * or any of the master's PLZ prefixes.
 */
export function isMasterInArea(
    plzBereiche: string[] | null | undefined,
    leadPlz: string | null | undefined,
    maxKm = LEAD_MATCH_RADIUS_KM
): boolean {
    const rawLead = (leadPlz || '').trim();
    const fiveMatch = rawLead.match(/\b\d{5}\b/);
    const cleanLeadPlz = fiveMatch ? fiveMatch[0] : rawLead.replace(/\D/g, '');
    if (cleanLeadPlz.length < 3) return false;

    const { codes, prefixes } = extractPlzTokens(plzBereiche);
    if (codes.length === 0 && prefixes.length === 0) return false;

    if (codes.includes(cleanLeadPlz)) return true;
    if (prefixes.some(pref => cleanLeadPlz.startsWith(pref))) return true;

    if (cleanLeadPlz.length === 5) {
        return codes.some(code => isWithinRadius(code, cleanLeadPlz, maxKm));
    }

    return false;
}

/**
 * Returns true if the master handles the lead's pest type.
 * If the master has not configured specific pests, all pests match.
 */
export function doesMasterHandlePest(
    pestsHandled: string[] | null | undefined,
    leadSchaedling: string | null | undefined
): boolean {
    if (!Array.isArray(pestsHandled) || pestsHandled.length === 0) return true;
    if (!leadSchaedling || !leadSchaedling.trim()) return true;

    const leadLower = leadSchaedling.toLowerCase();
    if (
        leadLower.includes('unbekannt') ||
        leadLower.includes('beratung') ||
        leadLower.includes('sonstig') ||
        leadLower.includes('andere')
    ) {
        return true;
    }

    let handlesOther = false;
    for (const entry of pestsHandled) {
        if (typeof entry !== 'string') continue;
        const lower = entry.toLowerCase();
        if (lower.includes('sonstig')) {
            handlesOther = true;
            continue;
        }
        const tokens = lower.split(/[&/,]+/).map(t => t.trim()).filter(Boolean);
        for (const token of tokens) {
            const stems = KNOWN_PEST_STEMS[token] || [token];
            if (stems.some(stem => leadLower.includes(stem))) return true;
        }
    }

    if (handlesOther) {
        const isKnownMainPest = ALL_KNOWN_STEMS.some(stem => leadLower.includes(stem));
        if (!isKnownMainPest) return true;
    }

    return false;
}

/**
 * Deterministic UUID representation of a numeric master.id so it fits
 * into Postgres's uuid[] column `leads.rejected_by` even when user_id is null.
 */
export function masterRejectionKey(masterId: number | string): string {
    const digits = String(masterId).replace(/\D/g, '').padStart(12, '0').slice(-12);
    return `00000000-0000-0000-0000-${digits}`;
}

export function isRejectedByMaster(
    rejectedBy: string[] | null | undefined,
    master: { id: number | string; user_id?: string | null }
): boolean {
    if (!Array.isArray(rejectedBy) || rejectedBy.length === 0) return false;
    const key = masterRejectionKey(master.id);
    return rejectedBy.some(
        v => v === key || (master.user_id && v === master.user_id) || v === String(master.id)
    );
}

export function isMasterEligibleForLead(
    master: MatchableMaster,
    lead: MatchableLead,
    maxKm = LEAD_MATCH_RADIUS_KM
): boolean {
    if (master.is_active !== true) return false;
    if (isB2BLead(lead)) return false;
    if (isRejectedByMaster(lead.rejected_by, master)) return false;
    if (!isMasterInArea(master.plz_bereiche, lead.plz, maxKm)) return false;
    if (!doesMasterHandlePest(master.pests_handled, lead.schaedling)) return false;
    return true;
}

/**
 * Fetches all active partners eligible for the given lead (broadcast pool).
 */
export async function findMatchingPartners(
    supabase: any,
    lead: MatchableLead,
    maxKm = LEAD_MATCH_RADIUS_KM
): Promise<MatchableMaster[]> {
    if (isB2BLead(lead)) return [];

    const { data: masters, error } = await supabase
        .from('masters')
        .select('id, user_id, name, email, is_active, plz_bereiche, pests_handled, telegram_chat_id, billing_model, credits')
        .eq('is_active', true);

    if (error || !masters || masters.length === 0) return [];

    return (masters as MatchableMaster[]).filter(m => isMasterEligibleForLead(m, lead, maxKm));
}

/**
 * Notifies all matching partners in parallel via Telegram and E-Mail.
 */
export async function notifyMatchingPartners(
    masters: MatchableMaster[],
    lead: MatchableLead,
    options?: { reopened?: boolean }
) {
    if (masters.length === 0) return;

    const heading = options?.reopened
        ? 'Auftrag wieder verfügbar in Ihrer Nähe!'
        : 'Neuer Auftrag in Ihrer Nähe!';

    const tasks = masters.map(async (master) => {
        const jobs: Promise<unknown>[] = [];

        if (master.telegram_chat_id && master.telegram_chat_id.trim()) {
            const tgMessage =
                `<b>${heading}</b>\n\n` +
                `<b>PLZ:</b> ${esc(lead.plz)}\n` +
                `<b>Schädling:</b> ${esc(lead.schaedling || 'Nicht angegeben')}\n` +
                `<b>Kundentyp:</b> ${esc(lead.kunde_typ || '-')}${lead.objekt_typ ? ` (${esc(lead.objekt_typ)})` : ''}\n` +
                `<b>Befall:</b> ${esc(lead.befall || '-')}${lead.raeume ? `, ${esc(lead.raeume)} Räume` : ''}\n\n` +
                `Wer zuerst annimmt, erhält den Auftrag.\n` +
                `<a href="${SITE.url}/dashboard">Jetzt im Dashboard annehmen</a>`;

            jobs.push(
                sendTelegramMessage(master.telegram_chat_id.trim(), tgMessage)
                    .catch(e => console.error(`[TG master ${master.id}] Error:`, e))
            );
        }

        if (master.email && master.email.trim()) {
            jobs.push(
                sendPartnerLeadNotification(master.email.trim(), master.name || '', lead, master.id)
                    .catch(e => console.error(`[Email master ${master.id}] Error:`, e))
            );
        }

        await Promise.allSettled(jobs);
    });

    await Promise.allSettled(tasks);
}

