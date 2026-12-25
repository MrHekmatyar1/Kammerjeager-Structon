'use server';

import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import { PARTNER_DOCS_BUCKET, PARTNER_DOC_TYPES } from '@/lib/partnerDocs';
import { findAuthUserByEmail, flagUserVerified } from '@/lib/partnerVerification';
import { ADMIN_EMAIL } from '@/lib/security';

/**
 * Verified server-side admin check using supabase.auth.getUser()
 * (never trusts unverified cookie payload from getSession()).
 */
async function assertAdmin() {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
        throw new Error('Unauthorized');
    }
    return user;
}

const ALLOWED_LEAD_STATUSES = [
    'neu', 'unassigned', 'angenommen', 'kontaktiert', 'termin_vereinbart',
    'in_arbeit', 'in_bearbeitung', 'abgeschlossen', 'storniert',
];

const MASTER_EDIT_FIELDS = [
    'name', 'firma', 'phone', 'email', 'is_active',
    'telegram_chat_id', 'billing_model', 'plz_bereiche', 'pests_handled', 'credits',
] as const;

const LEAD_EDIT_FIELDS = [
    'plz', 'name', 'firma', 'telefon', 'email', 'strasse', 'hausnummer', 'etage',
    'kunde_typ', 'objekt_typ', 'flaeche', 'schaedling', 'raeume', 'befall',
    'zugang', 'zugang_beschreibung', 'status', 'termin_time',
] as const;

function pickAllowed(input: Record<string, any>, allowed: readonly string[]) {
    const out: Record<string, any> = {};
    if (!input || typeof input !== 'object') return out;
    for (const key of allowed) {
        if (input[key] !== undefined) out[key] = input[key];
    }
    return out;
}

export async function updateLeadStatus(id: number, status: string) {
    await assertAdmin();
    if (!ALLOWED_LEAD_STATUSES.includes(status)) {
        throw new Error('Invalid status');
    }

    const { error } = await supabaseAdmin
        .from('leads')
        .update({ status })
        .eq('id', id);

    if (error) {
        console.error('[Admin] Error updating lead:', error);
        throw new Error('Failed to update lead');
    }

    revalidatePath('/admin');
    return { success: true };
}

export async function getMasters() {
    await assertAdmin();

    const { data, error } = await supabaseAdmin
        .from('masters')
        .select('*')
        .order('name');

    if (error) {
        console.error('[Admin] Error fetching masters:', error);
        throw new Error('Failed to fetch masters');
    }

    return data;
}

export async function assignLeadManually(
    leadId: number,
    masterId: number,
    overrideType: string | null,
    overrideValue: number | null
) {
    await assertAdmin();

    const updates: Record<string, any> = {
        master_id: masterId,
        status: 'neu',
    };

    if (overrideType && ['free', 'fixed', 'percentage'].includes(overrideType)) {
        updates.billing_override_type = overrideType;
        updates.billing_override_value = overrideValue;
    } else {
        updates.billing_override_type = null;
        updates.billing_override_value = null;
    }

    const { error } = await supabaseAdmin
        .from('leads')
        .update(updates)
        .eq('id', leadId);

    if (error) {
        console.error('[Admin] Error assigning lead manually:', error);
        throw new Error('Failed to assign lead');
    }

    revalidatePath('/admin');
    return { success: true };
}

export async function updateMasterProfile(id: number, updates: any) {
    await assertAdmin();

    const safeUpdates = pickAllowed(updates, MASTER_EDIT_FIELDS);
    if (Object.keys(safeUpdates).length === 0) {
        return { success: true };
    }

    const { error } = await supabaseAdmin
        .from('masters')
        .update(safeUpdates)
        .eq('id', id);

    if (error) {
        console.error('[Admin] Error updating master:', error);
        throw new Error('Failed to update master profile');
    }

    // Admin activating a master counts as approval -> remember it on the auth user
    if (safeUpdates.is_active === true) {
        const { data: m } = await supabaseAdmin.from('masters').select('user_id').eq('id', id).maybeSingle();
        if (m?.user_id) await flagUserVerified(m.user_id, true);
    }

    revalidatePath('/admin/masters');
    return { success: true };
}

export async function setFreeLeads(id: number, days: number) {
    await assertAdmin();

    let free_leads_until = null;
    if (Number.isFinite(days) && days > 0) {
        const date = new Date();
        date.setDate(date.getDate() + Math.min(days, 3650));
        free_leads_until = date.toISOString();
    }

    const { error } = await supabaseAdmin
        .from('masters')
        .update({ free_leads_until })
        .eq('id', id);

    if (error) {
        console.error('[Admin] Error setting free leads:', error);
        throw new Error('Failed to set free leads');
    }

    revalidatePath('/admin/masters');
    return { success: true };
}

export async function getKundenUsers() {
    await assertAdmin();

    const { data, error } = await supabaseAdmin.auth.admin.listUsers();

    if (error) {
        console.error('[Admin] Error fetching users:', error);
        throw new Error('Failed to fetch kunden users');
    }

    const kunden = data.users.filter(u => u.user_metadata?.role === 'kunden');

    return kunden.map(u => ({
        id: u.id,
        email: u.email,
        name: u.user_metadata?.name || '',
        telefon: u.user_metadata?.telefon || '',
        firma: u.user_metadata?.firma || '',
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
    }));
}

export async function updateKundeProfile(
    id: string,
    updates: { name?: string; email?: string; password?: string; telefon?: string; firma?: string }
) {
    await assertAdmin();

    const adminUpdates: any = {};
    if (updates.email) adminUpdates.email = updates.email;
    if (updates.password) adminUpdates.password = updates.password;
    if (updates.name !== undefined || updates.telefon !== undefined || updates.firma !== undefined) {
        const { data: userData } = await supabaseAdmin.auth.admin.getUserById(id);
        const existingMeta = userData.user?.user_metadata || {};

        adminUpdates.user_metadata = { ...existingMeta };
        if (updates.name !== undefined) adminUpdates.user_metadata.name = updates.name;
        if (updates.telefon !== undefined) adminUpdates.user_metadata.telefon = updates.telefon;
        if (updates.firma !== undefined) adminUpdates.user_metadata.firma = updates.firma;
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(id, adminUpdates);

    if (error) {
        console.error('[Admin] Error updating kunde:', error);
        throw new Error('Failed to update kunde profile');
    }

    revalidatePath('/admin/kunden');
    return { success: true };
}

export async function deleteLead(id: number) {
    await assertAdmin();

    const { error } = await supabaseAdmin.from('leads').delete().eq('id', id);
    if (error) {
        console.error('[Admin] Error deleting lead:', error);
        throw new Error('Failed to delete lead');
    }

    revalidatePath('/admin');
    return { success: true };
}

export async function deleteMaster(id: number) {
    await assertAdmin();

    const { error } = await supabaseAdmin.from('masters').delete().eq('id', id);
    if (error) {
        console.error('[Admin] Error deleting master:', error);
        throw new Error('Failed to delete master');
    }

    revalidatePath('/admin/masters');
    return { success: true };
}

export async function deleteKunde(id: string) {
    await assertAdmin();

    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) {
        console.error('[Admin] Error deleting kunde:', error);
        throw new Error('Failed to delete kunde');
    }

    revalidatePath('/admin/kunden');
    return { success: true };
}

export async function updateLeadProfile(id: number, updates: any) {
    await assertAdmin();

    const safeUpdates = pickAllowed(updates, LEAD_EDIT_FIELDS);
    if (Object.keys(safeUpdates).length === 0) {
        return { success: true };
    }

    const { error } = await supabaseAdmin
        .from('leads')
        .update(safeUpdates)
        .eq('id', id);

    if (error) {
        console.error('[Admin] Error updating lead profile:', error);
        throw new Error('Failed to update lead profile');
    }

    revalidatePath('/admin');
    return { success: true };
}

// ─── Partner-Prüfung (Nachweise: Gewerbeanmeldung, Sachkundenachweis, Haftpflicht) ───────────────

const DOCS_MARKER_RE = /\[Dokumente: ([0-9a-f-]{36})\]\s*/i;

export async function getPartnerAnfragen() {
    await assertAdmin();

    const { data, error } = await supabaseAdmin
        .from('partner_anfragen')
        .select('*')
        .order('erstellt_am', { ascending: false });

    if (error) {
        console.error('[Admin] Error fetching partner_anfragen:', error);
        throw new Error('Failed to fetch partner requests');
    }

    return Promise.all((data || []).map(async (row: any) => {
        const match = typeof row.anmerkung === 'string' ? row.anmerkung.match(DOCS_MARKER_RE) : null;
        const folder = match?.[1] || null;
        const dokumente: { key: string; label: string; url: string | null; name: string | null }[] = [];

        if (folder) {
            const { data: files } = await supabaseAdmin.storage.from(PARTNER_DOCS_BUCKET).list(folder);
            for (const doc of PARTNER_DOC_TYPES) {
                const file = (files || []).find(f => f.name.startsWith(`${doc.key}.`));
                let url: string | null = null;
                if (file) {
                    const { data: signed } = await supabaseAdmin.storage
                        .from(PARTNER_DOCS_BUCKET)
                        .createSignedUrl(`${folder}/${file.name}`, 60 * 60); // 1 hour
                    url = signed?.signedUrl || null;
                }
                dokumente.push({ key: doc.key, label: doc.label, url, name: file?.name || null });
            }
        }

        return {
            ...row,
            anmerkung: typeof row.anmerkung === 'string' ? row.anmerkung.replace(DOCS_MARKER_RE, '').trim() : row.anmerkung,
            dokumente,
        };
    }));
}

export async function approvePartnerAnfrage(id: number | string) {
    await assertAdmin();

    const { data: row, error: readError } = await supabaseAdmin
        .from('partner_anfragen')
        .select('email')
        .eq('id', id)
        .maybeSingle();
    if (readError || !row) throw new Error('Anfrage nicht gefunden');

    const { error } = await supabaseAdmin.from('partner_anfragen').update({ status: 'geprueft' }).eq('id', id);
    if (error) {
        console.error('[Admin] Error approving partner request:', error);
        throw new Error('Failed to approve partner');
    }

    const user = await findAuthUserByEmail(row.email);
    if (user) await flagUserVerified(user.id, true);
    await supabaseAdmin.from('masters').update({ is_active: true }).ilike('email', row.email);

    revalidatePath('/admin/partner');
    revalidatePath('/admin/masters');
    return { success: true };
}

export async function rejectPartnerAnfrage(id: number | string) {
    await assertAdmin();

    const { data: row, error: readError } = await supabaseAdmin
        .from('partner_anfragen')
        .select('email')
        .eq('id', id)
        .maybeSingle();
    if (readError || !row) throw new Error('Anfrage nicht gefunden');

    const { error } = await supabaseAdmin.from('partner_anfragen').update({ status: 'abgelehnt' }).eq('id', id);
    if (error) {
        console.error('[Admin] Error rejecting partner request:', error);
        throw new Error('Failed to reject partner');
    }

    const user = await findAuthUserByEmail(row.email);
    if (user) await flagUserVerified(user.id, false);
    await supabaseAdmin.from('masters').update({ is_active: false }).ilike('email', row.email);

    revalidatePath('/admin/partner');
    revalidatePath('/admin/masters');
    return { success: true };
}
