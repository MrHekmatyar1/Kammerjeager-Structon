// WhatsApp notification helper: supports Meta WhatsApp Cloud API OR Twilio WhatsApp API.
// If neither is configured via env vars, returns a pre-filled wa.me link as fallback for manual 1-click send.

/**
 * Normalizes a German / international phone number into E.164 digits (e.g. "+491701234567").
 * Returns null if the string doesn't look like a valid phone number.
 */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    let digits = trimmed.replace(/[^\d+]/g, '');
    if (digits.startsWith('00')) {
        digits = '+' + digits.slice(2);
    } else if (digits.startsWith('0')) {
        // Default to Germany (+49) for local German numbers
        digits = '+49' + digits.slice(1);
    } else if (!digits.startsWith('+')) {
        digits = '+' + digits;
    }

    const onlyDigits = digits.replace(/\D/g, '');
    if (onlyDigits.length < 8 || onlyDigits.length > 15) return null;
    return `+${onlyDigits}`;
}

export function buildWhatsAppLink(phone: string, text: string): string | null {
    const normalized = normalizeWhatsAppNumber(phone);
    if (!normalized) return null;
    const digits = normalized.replace(/\D/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export interface WhatsAppResult {
    sent: boolean;
    provider?: 'meta' | 'twilio';
    reason?: 'invalid_number' | 'not_configured' | 'api_error';
    waLink?: string | null;
}

export async function sendWhatsAppMessage(rawPhone: string, text: string): Promise<WhatsAppResult> {
    const normalized = normalizeWhatsAppNumber(rawPhone);
    if (!normalized) {
        return { sent: false, reason: 'invalid_number', waLink: null };
    }
    const waLink = buildWhatsAppLink(normalized, text);

    // Option 1: Meta WhatsApp Business Cloud API
    const metaToken = process.env.WHATSAPP_CLOUD_TOKEN;
    const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (metaToken && metaPhoneId) {
        try {
            const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(metaPhoneId)}/messages`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${metaToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to: normalized.replace(/\D/g, ''),
                    type: 'text',
                    text: { preview_url: false, body: text },
                }),
            });
            if (!res.ok) {
                console.error('[WhatsApp Meta API Error]:', await res.text());
                return { sent: false, provider: 'meta', reason: 'api_error', waLink };
            }
            return { sent: true, provider: 'meta', waLink };
        } catch (err) {
            console.error('[WhatsApp Meta Error]:', err);
            return { sent: false, provider: 'meta', reason: 'api_error', waLink };
        }
    }

    // Option 2: Twilio WhatsApp API
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_WHATSAPP_FROM; // e.g. "whatsapp:+14155238886" or "+49..."
    if (twilioSid && twilioToken && twilioFrom) {
        try {
            const fromFormatted = twilioFrom.startsWith('whatsapp:') ? twilioFrom : `whatsapp:${twilioFrom}`;
            const form = new URLSearchParams({
                From: fromFormatted,
                To: `whatsapp:${normalized}`,
                Body: text,
            });
            const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
            const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`, {
                method: 'POST',
                headers: {
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: form.toString(),
            });
            if (!res.ok) {
                console.error('[WhatsApp Twilio API Error]:', await res.text());
                return { sent: false, provider: 'twilio', reason: 'api_error', waLink };
            }
            return { sent: true, provider: 'twilio', waLink };
        } catch (err) {
            console.error('[WhatsApp Twilio Error]:', err);
            return { sent: false, provider: 'twilio', reason: 'api_error', waLink };
        }
    }

    // Not configured yet — return wa.me fallback link so admin can still send in 1 click
    return { sent: false, reason: 'not_configured', waLink };
}
