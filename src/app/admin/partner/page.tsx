import { getPartnerAnfragen } from '../actions';
import PartnerAnfragenTable from '@/components/admin/PartnerAnfragenTable';

export const revalidate = 0;

export default async function AdminPartnerPage() {
    let rows: any[] = [];
    let setupError = false;

    try {
        rows = await getPartnerAnfragen();
    } catch {
        setupError = true;
    }

    const toCheck = rows.filter(r => (r.status || 'neu') === 'neu').length;

    return (
        <div className="space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Partner-Prüfung</h1>
                    <p className="text-sm mt-1 mb-0" style={{ color: '#cbd5e1' }}>
                        Gewerbeanmeldung, Sachkundenachweis und Haftpflicht prüfen, bevor ein Partner Aufträge erhält.
                    </p>
                </div>
                <div className="bg-[#1e1e1e] px-4 py-2 rounded-lg border border-[#333] shadow-sm flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                    <span className="text-sm font-bold text-white">{toCheck} zu prüfen</span>
                </div>
            </header>

            {setupError ? (
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-xl p-6 text-slate-300 text-sm">
                    Die Tabelle <code className="text-amber-400">partner_anfragen</code> fehlt noch in Supabase.
                    Bitte einmalig <code className="text-amber-400">supabase/partner_anfragen.sql</code> im Supabase SQL-Editor ausführen.
                </div>
            ) : (
                <PartnerAnfragenTable initialRows={rows} />
            )}
        </div>
    );
}

