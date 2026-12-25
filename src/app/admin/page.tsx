import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ADMIN_EMAIL } from '@/lib/security';
import LeadsTable from '@/components/admin/LeadsTable';
import { getMasters } from './actions';

export const revalidate = 0; // Всегда свежие данные для админки

export default async function AdminPage() {
    // Defense-in-depth: verify admin identity inside the page itself (not only in layout)
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
        redirect('/');
    }

    // Получаем все лиды, сортируем по дате создания (новые сверху)
    const { data: leads, error } = await supabaseAdmin
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('[Admin] Error fetching leads:', error);
        return (
            <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
                Fehler beim Laden der Leads. Bitte versuchen Sie es später erneut.
            </div>
        );
    }

    const masters = await getMasters();

    return (
        <div className="space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Leads Übersicht</h1>

                </div>
                <div className="bg-[#1e1e1e] px-4 py-2 rounded-lg border border-[#333] shadow-sm flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-sm font-bold text-white">{leads?.length || 0} Leads gesamt</span>
                </div>
            </header>

            {/* Таблица лидов */}
            <LeadsTable initialLeads={leads || []} masters={masters || []} />
        </div>
    );
}
