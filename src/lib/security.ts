// Server-side security helpers: HMAC tokens, safe redirects, rate limiting, HTML escaping, safe DB lookups.

import crypto from 'crypto';
import type { NextRequest } from 'next/server';

export const ADMIN_EMAIL = 'edorkalchuk@gmail.com';

/** Escape untrusted text before inserting into HTML emails or templates. */
export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** Bound string length safely and trim whitespace. */
export function cleanText(value: unknown, maxLen = 500): string {
    if (typeof value !== 'string') return '';
    return value.trim().slice(0, maxLen);
}

/**
 * Prevents open redirects: only allows relative paths starting with a single '/'.
 */
export function sanitizeRedirectPath(input: string | null | undefined, fallback = '/dashboard'): string {
    if (!input || typeof input !== 'string') return fallback;
    const trimmed = input.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
        return fallback;
    }
    if (/[\r\n\0]/.test(trimmed)) return fallback;
    try {
        const parsed = new URL(trimmed, 'https://example.invalid');
        if (parsed.origin !== 'https://example.invalid') return fallback;
        return parsed.pathname + parsed.search + parsed.hash;
    } catch {
        return fallback;
    }
}

function getSigningSecret(): string {
    const secret = process.env.EMAIL_ACTION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) {
        throw new Error('Missing signing secret');
    }
    return secret;
}

/**
 * Generates an HMAC-SHA256 token binding a leadId + masterId for one-click email links.
 */
export function signEmailAcceptToken(leadId: number | string, masterId: number | string): string {
    return crypto
        .createHmac('sha256', getSigningSecret())
        .update(`accept:${String(leadId)}:${String(masterId)}`)
        .digest('hex');
}

/**
 * Constant-time verification of an email accept token.
 */
export function verifyEmailAcceptToken(
    leadId: number | string,
    masterId: number | string,
    token: string | null | undefined
): boolean {
    if (!token || typeof token !== 'string' || !/^[0-9a-f]{64}$/i.test(token)) {
        return false;
    }
    const expected = signEmailAcceptToken(leadId, masterId);
    const a = Buffer.from(token.toLowerCase(), 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

/**
 * Safe master lookup by authenticated user — avoids unquoted PostgREST `.or()` string interpolation.
 */
export async function findMasterForUser<T = any>(
    supabase: any,
    user: { id: string; email?: string | null },
    select = '*'
): Promise<{ data: T | null; error: any }> {
    const byId = await supabase
        .from('masters')
        .select(select)
        .eq('user_id', user.id)
        .maybeSingle();

    if (byId.error || byId.data) return byId;

    if (!user.email) return { data: null, error: null };

    return supabase
        .from('masters')
        .select(select)
        .ilike('email', user.email.trim())
        .maybeSingle();
}

/**
 * Extract best-effort client IP from reverse-proxy headers (Vercel / Cloudflare / standard).
 */
export function getClientIp(req: NextRequest): string {
    const fwd = req.headers.get('x-forwarded-for');
    if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
    return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

// Lightweight in-memory sliding-window rate limiter (protects single-instance bursts / bots).
const rateStore = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = (rateStore.get(key) || []).filter(ts => ts > cutoff);

    if (prev.length >= maxRequests) {
        rateStore.set(key, prev);
        return false;
    }

    prev.push(now);
    rateStore.set(key, prev);

    // Prevent unbounded growth on long-lived instances
    if (rateStore.size > 5000) {
        for (const [k, list] of rateStore.entries()) {
            const kept = list.filter(ts => ts > cutoff);
            if (kept.length === 0) rateStore.delete(k);
            else rateStore.set(k, kept);
        }
    }

    return true;
}

