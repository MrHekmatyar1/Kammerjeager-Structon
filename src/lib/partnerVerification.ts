// Server-only helpers: partner verification ("geprüft") state
// Ein Partner gilt als geprüft, wenn der Admin seine Nachweise freigegeben hat.
// Speicherung ohne Schema-Änderung:
//  - auth user app_metadata.partner_verified = true (nur per Service-Key änderbar)
//  - partner_anfragen.status = 'geprueft' (gleiche E-Mail)

import { supabaseAdmin } from '@/lib/supabase/admin';
import { PARTNER_DOCS_BUCKET, PARTNER_DOC_MAX_BYTES, PARTNER_DOC_MIME_TYPES } from '@/lib/partnerDocs';

const ADMIN_EMAIL = 'edorkalchuk@gmail.com';

/** Create the private documents bucket if it does not exist yet. */
export async function ensureDocsBucket() {
    const { data } = await supabaseAdmin.storage.getBucket(PARTNER_DOCS_BUCKET);
    if (data) return;
    const { error } = await supabaseAdmin.storage.createBucket(PARTNER_DOCS_BUCKET, {
        public: false,
        fileSizeLimit: PARTNER_DOC_MAX_BYTES,
        allowedMimeTypes: Object.keys(PARTNER_DOC_MIME_TYPES),
    });
    // Ignore "already exists" race conditions
    if (error && !/already exists/i.test(error.message)) throw error;
}

/** Find an auth user by e-mail (case-insensitive). */
export async function findAuthUserByEmail(email: string) {
    const target = email.trim().toLowerCase();
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) return null;
    return data.users.find(u => (u.email || '').toLowerCase() === target) || null;
}

/** Mark an auth user as verified partner (stored in app_metadata). */
export async function flagUserVerified(userId: string, verified: boolean) {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const existing = data.user?.app_metadata || {};
    await supabaseAdmin.auth.admin.updateUserById(userId, {
        app_metadata: { ...existing, partner_verified: verified },
    });
}

/** True if the partner has been approved by the admin. */
export async function isPartnerVerified(user: { email?: string | null; app_metadata?: Record<string, any> | null }) {
    if (user.app_metadata?.partner_verified === true) return true;
    if (user.email?.toLowerCase() === ADMIN_EMAIL) return true;
    if (!user.email) return false;
    const { data } = await supabaseAdmin
        .from('partner_anfragen')
        .select('status')
        .ilike('email', user.email.trim())
        .eq('status', 'geprueft')
        .limit(1);
    return !!(data && data.length > 0);
}

