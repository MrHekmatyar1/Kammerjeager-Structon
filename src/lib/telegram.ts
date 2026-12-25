export async function sendTelegramMessage(chatId: string, message: string) {
    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

    if (!TELEGRAM_BOT_TOKEN) {
        console.warn('No Telegram Bot Token provided. Skipping message.');
        return false;
    }

    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: 'HTML',
                disable_web_page_preview: true,
                link_preview_options: { is_disabled: true },
            })
        });

        if (!res.ok) {
            const errorText = await res.text();
            console.error('[Telegram API Error]:', errorText);
            return false;
        }

        return true;
    } catch (e) {
        console.error('[Telegram Error]:', e);
        return false;
    }
}

/** Escape user input before putting it into an HTML-formatted Telegram message. */
export function escapeTelegramHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/** Send a message to the admin chat (ADMIN_TELEGRAM_CHAT_ID). Never throws. */
export async function notifyAdminTelegram(message: string) {
    const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
    if (!adminChatId) return false;
    try {
        return await sendTelegramMessage(adminChatId, message);
    } catch (e) {
        console.error('[Admin TG Error]:', e);
        return false;
    }
}