import { redirect } from 'next/navigation';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { findMasterForUser } from '@/lib/security';
import ConfirmClient from './ConfirmClient';

export default async function PartnerConfirmPage({ params }: { params: Promise<{ leadId: string }> }) {
    const { leadId } = await params;
    const numericLeadId = Number(leadId);

    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        const safeNext = Number.isInteger(numericLeadId) && numericLeadId > 0
            ? `/partner/confirm/${numericLeadId}`
            : '/dashboard/orders';
        redirect(`/?next=${encodeURIComponent(safeNext)}`);
    }

    if (!Number.isInteger(numericLeadId) || numericLeadId <= 0) {
        return (
            <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'sans-serif' }}>
                <h2>Auftrag nicht gefunden</h2>
            </div>
        );
    }

    const { data: master } = await findMasterForUser(supabaseAdmin, user, 'id, billing_model');
    if (!master) {
        return (
            <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'sans-serif' }}>
                <h2>Kein Zugriff auf diesen Auftrag</h2>
            </div>
        );
    }

    const { data: lead } = await supabaseAdmin
        .from('leads')
        .select('*')
        .eq('id', numericLeadId)
        .eq('master_id', master.id)
        .maybeSingle();

    if (!lead) {
        return (
            <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'sans-serif' }}>
                <h2>Kein Zugriff auf diesen Auftrag</h2>
            </div>
        );
    }

    if (lead.status === 'abgeschlossen') {
        return (
            <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'sans-serif', background: '#f8fafc', minHeight: '100vh' }}>
                <div style={{ background: '#fff', padding: '32px 24px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', maxWidth: '400px', margin: '40px auto' }}>
                    <h2 style={{ color: '#0f172a', marginBottom: '12px', fontSize: '20px' }}>Bereits abgeschlossen</h2>
                    <p style={{ color: '#475569', fontSize: '15px' }}>Dieser Auftrag wurde bereits erfolgreich abgeschlossen.</p>
                </div>
            </div>
        );
    }

    return (
        <ConfirmClient lead={lead} billingModel={master.billing_model || 'pay_per_lead'} />
    );
}
