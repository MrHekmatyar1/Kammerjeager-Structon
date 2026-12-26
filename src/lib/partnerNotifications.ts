// Multi-channel partner notifications: ALWAYS sends approval/rejection and manual lead notices
// across EVERY channel the partner provided (Email + Telegram + WhatsApp), regardless of lead preference.

import { sendPartnerApprovalEmail, sendPartnerRejectionEmail, sendPartnerLeadNotification } from '@/lib/email/resend';
import { sendTelegramMessage, escapeTelegramHtml as esc } from '@/lib/telegram';
import { sendWhatsAppMessage, buildWhatsAppLink } from '@/lib/whatsapp';
import { SITE } from '@/lib/site.config';

export interface PartnerChannels {
    name?: string | null;
    email?: string | null;
    telegramChatId?: string | null;
    whatsapp?: string | null;
}

export interface DeliveryReport {
    email: 'sent' | 'fallback' | 'failed' | 'skipped';
    telegram: 'sent' | 'failed' | 'skipped';
    whatsapp: 'sent' | 'not_configured' | 'failed' | 'skipped';
    waLink: string | null;
}

/**
 * Notify partner of approval or rejection across ALL available channels simultaneously
 * (Email + Telegram + WhatsApp).
 */
export async function notifyPartnerVerificationDecision(
    decision: 'approved' | 'rejected',
    channels: PartnerChannels,
    reason?: string
): Promise<DeliveryReport> {
    const report: DeliveryReport = {
        email: 'skipped',
        telegram: 'skipped',
        whatsapp: 'skipped',
        waLink: null,
    };

    const name = channels.name?.trim() || 'Partner';
    const email = channels.email?.trim() || '';
    const tgId = channels.telegramChatId?.trim() || '';
    const whatsapp = channels.whatsapp?.trim() || '';
    const cleanReason = reason?.trim() || '';

    const tgText = decision === 'approved'
        ? `<b>Ihr Partnerkonto wurde freigeschaltet!</b>\n\n` +
          `Hallo ${esc(name)},\n` +
          `Ihre Nachweise (Gewerbeanmeldung, Sachkundenachweis, Haftpflicht) wurden erfolgreich geprüft.\n\n` +
          `Sie können sich jetzt im Partner-Portal anmelden und Aufträge annehmen:\n` +
          `<a href="${SITE.url}/dashboard">${SITE.url}/dashboard</a>`
        : `<b>Rückmeldung zu Ihrer Partner-Bewerbung</b>\n\n` +
          `Hallo ${esc(name)},\n` +
          `nach Prüfung Ihrer Unterlagen können wir Ihr Partnerkonto derzeit leider nicht freischalten.` +
          (cleanReason ? `\n\n<b>Hinweis:</b> ${esc(cleanReason)}` : '') +
          `\n\nBei Rückfragen oder aktualisierten Nachweisen schreiben Sie uns an ${esc(SITE.emailContact)}.`;

    const waText = decision === 'approved'
        ? `Hallo ${name}, Ihre Nachweise bei Kammerjäger Structon wurden erfolgreich geprüft und Ihr Partnerkonto ist jetzt freigeschaltet. Sie können sich im Partner-Portal anmelden und Aufträge annehmen: ${SITE.url}/dashboard`
        : `Hallo ${name}, nach Prüfung Ihrer Unterlagen bei Kammerjäger Structon können wir Ihr Partnerkonto derzeit leider nicht freischalten.` +
          (cleanReason ? ` Hinweis: ${cleanReason}` : '') +
          ` Bei Rückfragen oder aktualisierten Nachweisen schreiben Sie uns an ${SITE.emailContact}.`;

    const jobs: Promise<void>[] = [];

    // 1. E-Mail (always attempted if email is present)
    if (email) {
        jobs.push((async () => {
            const res = decision === 'approved'
                ? await sendPartnerApprovalEmail(email, name)
                : await sendPartnerRejectionEmail(email, name, cleanReason || undefined);
            if (res.success && (res as any).fallback) report.email = 'fallback';
            else if (res.success) report.email = 'sent';
            else report.email = 'failed';
        })());
    }

    // 2. Telegram (always attempted if Telegram Chat-ID is present)
    if (tgId) {
        jobs.push((async () => {
            const ok = await sendTelegramMessage(tgId, tgText);
            report.telegram = ok ? 'sent' : 'failed';
        })());
    }

    // 3. WhatsApp (always attempted if WhatsApp number is present)
    if (whatsapp) {
        report.waLink = buildWhatsAppLink(whatsapp, waText);
        jobs.push((async () => {
            const res = await sendWhatsAppMessage(whatsapp, waText);
            if (res.sent) report.whatsapp = 'sent';
            else if (res.reason === 'not_configured') report.whatsapp = 'not_configured';
            else report.whatsapp = 'failed';
        })());
    }

    await Promise.allSettled(jobs);
    return report;
}

/**
 * Notify a single partner across ALL their channels when an admin manually assigns a lead.
 */
export async function notifyPartnerManualLead(
    master: PartnerChannels & { id: number },
    lead: any
) {
    const jobs: Promise<unknown>[] = [];

    if (master.email?.trim()) {
        jobs.push(
            sendPartnerLeadNotification(master.email.trim(), master.name || '', lead, master.id)
                .catch(e => console.error('[Manual Assign Email] Error:', e))
        );
    }

    if (master.telegramChatId?.trim()) {
        const tgMessage =
            `<b>Neuer Auftrag für Sie zugewiesen!</b>\n\n` +
            `<b>PLZ:</b> ${esc(lead.plz)}\n` +
            `<b>Schädling:</b> ${esc(lead.schaedling || 'Nicht angegeben')}\n` +
            `<b>Kundentyp:</b> ${esc(lead.kunde_typ || '-')}${lead.objekt_typ ? ` (${esc(lead.objekt_typ)})` : ''}\n` +
            `<b>Befall:</b> ${esc(lead.befall || '-')}${lead.raeume ? `, ${esc(lead.raeume)} Räume` : ''}\n\n` +
            `<a href="${SITE.url}/dashboard">Jetzt im Dashboard ansehen</a>`;
        jobs.push(
            sendTelegramMessage(master.telegramChatId.trim(), tgMessage)
                .catch(e => console.error('[Manual Assign TG] Error:', e))
        );
    }

    if (master.whatsapp?.trim()) {
        const waText =
            `Neuer Auftrag bei Kammerjäger Structon (PLZ ${lead.plz}, ${lead.schaedling || 'Schädlingsbekämpfung'}). ` +
            `Jetzt im Dashboard annehmen: ${SITE.url}/dashboard`;
        jobs.push(
            sendWhatsAppMessage(master.whatsapp.trim(), waText)
                .catch(e => console.error('[Manual Assign WA] Error:', e))
        );
    }

    await Promise.allSettled(jobs);
}
