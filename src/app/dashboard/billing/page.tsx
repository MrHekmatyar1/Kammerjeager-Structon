'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CreditCard, AlertCircle, CheckCircle2, Settings } from 'lucide-react';

const PRESET_AMOUNTS = [50, 100, 250];

export default function DashboardBilling() {
    const [buying, setBuying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
    const [credits, setCredits] = useState<number>(0);
    const [billingModel, setBillingModel] = useState<string>('commission');
    const [customAmount, setCustomAmount] = useState<number | ''>('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('success') === 'true') {
                setNotice({ type: 'success', text: 'Zahlung erfolgreich! Ihr Guthaben wurde Ihrem Konto gutgeschrieben.' });
            } else if (params.get('canceled') === 'true') {
                setNotice({ type: 'info', text: 'Aufladung abgebrochen. Es wurde nichts abgebucht.' });
            } else if (params.get('error') === 'insufficient_funds') {
                setNotice({ type: 'error', text: 'Nicht genügend Guthaben für diesen Auftrag. Bitte laden Sie Ihr Konto auf.' });
            }
        }

        const fetchAccount = async () => {
            try {
                const res = await fetch('/api/partner/settings');
                if (res.ok) {
                    const data = await res.json();
                    if (data.master) {
                        setCredits(Number(data.master.credits) || 0);
                        setBillingModel(data.master.billing_model || 'commission');
                    }
                }
            } catch (err) {
                console.error('[billing] Failed to load account:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchAccount();
    }, []);

    const handleBuy = async (amount: number) => {
        try {
            setBuying(true);
            setError('');
            if (!Number.isInteger(amount) || amount < 10 || amount > 5000) {
                setError('Bitte geben Sie einen ganzen Betrag zwischen 10 € und 5.000 € ein.');
                setBuying(false);
                return;
            }
            const res = await fetch('/api/stripe/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount }),
            });
            const data = await res.json();

            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Fehler beim Erstellen der Zahlung.');
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Zahlung fehlgeschlagen.');
            setBuying(false);
        }
    };

    const isPayPerLead = billingModel === 'pay_per_lead';

    return (
        <div>
            <h1 className="font-heading text-[2.5rem] font-black uppercase mb-[8px] text-slate-900 dark-header-text leading-none">
                Abrechnung
            </h1>
            <p className="text-slate-500 dark-subtext text-[15px] mb-[28px]">
                Verwalten Sie Ihr Guthaben und Ihr aktives Abrechnungsmodell.
            </p>

            {notice && (
                <div
                    className={`p-[14px] rounded-[10px] mb-[20px] flex items-center justify-between gap-[10px] border text-[14px] font-medium ${
                        notice.type === 'success'
                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900 text-green-800 dark:text-green-400'
                            : notice.type === 'error'
                                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900 text-red-700 dark:text-red-400'
                                : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-300'
                    }`}
                >
                    <div className="flex items-center gap-[8px]">
                        {notice.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                        <span>{notice.text}</span>
                    </div>
                    <button
                        onClick={() => setNotice(null)}
                        className="bg-transparent border-none text-inherit cursor-pointer text-[18px] leading-none p-0 font-bold"
                    >
                        ×
                    </button>
                </div>
            )}

            {error && !isModalOpen && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 p-[14px] rounded-[10px] mb-[20px] flex items-center gap-[8px]">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span className="text-[14px] font-medium">{error}</span>
                </div>
            )}

            <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[24px] mb-[36px]">
                {/* Balance / Top-up via Stripe */}
                <div className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[12px] p-[24px] flex flex-col justify-between shadow-[0_4px_6px_-1px_rgba(0,0,0,0.08)]">
                    <div>
                        <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-slate-400 dark-subtext mb-[8px]">
                            Plattform-Guthaben
                        </div>
                        <div className="text-[32px] font-black text-slate-900 dark-header-text mb-[12px] leading-none">
                            {loading ? '…' : credits.toFixed(2).replace('.', ',')}{' '}
                            <span className="text-[18px] text-slate-400">€</span>
                        </div>
                        <div className="text-[13px] text-slate-500 dark-subtext leading-[1.6] mb-[20px]">
                            Laden Sie Ihr Guthaben sicher über Stripe (Karte oder PayPal) auf. Bei Fixpreis-Aufträgen wird die Gebühr automatisch bei Annahme abgezogen.
                        </div>
                    </div>

                    <div className="flex flex-col gap-[10px]">
                        <div className="grid grid-cols-3 gap-[8px]">
                            {PRESET_AMOUNTS.map(amt => (
                                <button
                                    key={amt}
                                    type="button"
                                    disabled={buying}
                                    onClick={() => handleBuy(amt)}
                                    className="py-[9px] rounded-[8px] border border-slate-300 dark:border-[#2a2a2a] bg-slate-50 dark:bg-[#161616] text-slate-900 dark-header-text hover:border-[#C8102E] hover:text-[#C8102E] text-[13px] font-bold cursor-pointer transition-colors disabled:opacity-50"
                                >
                                    +{amt} €
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => { setError(''); setIsModalOpen(true); }}
                            className="btn-color-hover w-full bg-[#C8102E] text-white border-none p-[12px] rounded-[8px] text-[14px] font-bold cursor-pointer flex items-center justify-center gap-[8px]"
                        >
                            <CreditCard className="w-4 h-4" />
                            Wunschbetrag aufladen
                        </button>
                    </div>
                </div>

                {/* Active Billing Model */}
                <div className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[12px] p-[24px] flex flex-col justify-between shadow-[0_4px_6px_-1px_rgba(0,0,0,0.08)]">
                    <div>
                        <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-slate-400 dark-subtext mb-[8px]">
                            Aktives Abrechnungsmodell
                        </div>
                        <div className="text-[22px] font-black text-slate-900 dark-header-text mb-[12px] leading-tight">
                            {loading ? '…' : isPayPerLead ? 'Fixpreis pro Lead (Prepaid)' : 'Provision (20 %)'}
                        </div>
                        <div className="text-[13px] text-slate-500 dark-subtext leading-[1.6] mb-[20px]">
                            {isPayPerLead
                                ? 'Sie zahlen einen festen Betrag pro angenommenem Auftrag direkt aus Ihrem Guthaben – unabhängig vom späteren Rechnungsbetrag.'
                                : 'Sie zahlen nur bei erfolgreich abgeschlossenem Auftrag 20 % Provision auf den Netto-Rechnungsbetrag. Es gibt keine Grundgebühr.'}
                        </div>
                    </div>

                    <Link
                        href="/dashboard/settings"
                        className="w-full bg-white dark:bg-[#161616] text-slate-900 dark-header-text border border-slate-300 dark:border-[#2a2a2a] p-[12px] rounded-[8px] text-[14px] font-semibold no-underline flex items-center justify-center gap-[8px] hover:bg-slate-50 dark:hover:bg-[#222222] transition-colors"
                    >
                        <Settings className="w-4 h-4" />
                        Modell in Einstellungen ändern
                    </Link>
                </div>
            </div>

            <div className="text-[16px] font-bold text-slate-900 dark-header-text mb-[12px]">Hinweise zu Rechnungen</div>
            <div className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[12px] p-[24px] text-slate-500 dark-subtext text-[14px] leading-[1.6] shadow-[0_2px_6px_rgba(0,0,0,0.05)]">
                Zahlungsbelege für Aufladungen werden direkt über Stripe an Ihre hinterlegte E-Mail-Adresse gesendet. Bei Fragen zur Abrechnung wenden Sie sich jederzeit an{' '}
                <a href="mailto:kontakt@kammerjaeger-structon.de" className="text-[#C8102E] font-semibold no-underline hover:underline">
                    kontakt@kammerjaeger-structon.de
                </a>.
            </div>

            {isModalOpen && (
                <>
                    <style>{`
                        @keyframes am-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
                        @keyframes am-card-in { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                    `}</style>
                    <div className="fixed inset-0 bg-black/60 z-[99999] animate-[am-backdrop-in_0.18s_ease_forwards] flex items-center justify-center p-[16px]" onClick={() => setIsModalOpen(false)}>
                        <div className="relative w-full max-w-[360px] animate-[am-card-in_0.22s_ease_forwards]" onClick={e => e.stopPropagation()}>
                            <div className="bg-white dark:bg-[#111111] w-full relative z-10 rounded-[14px] border border-slate-200 dark:border-[#2a2a2a] shadow-[0_12px_48px_rgba(0,0,0,0.25)] p-[24px]">
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="absolute top-[12px] right-[12px] w-[28px] h-[28px] border border-slate-200 dark:border-[#2a2a2a] bg-white dark:bg-[#161616] rounded-full cursor-pointer flex items-center justify-center text-slate-500 dark-header-text hover:text-slate-700 dark:hover:text-white transition-colors"
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>

                                <div className="font-heading font-black uppercase text-slate-900 dark-header-text text-center" style={{ fontSize: '20px', lineHeight: 1.15, marginBottom: '6px' }}>
                                    Guthaben aufladen
                                </div>
                                <div className="text-[13px] text-slate-500 dark-subtext text-center mb-[18px]">
                                    Geben Sie einen ganzen Betrag zwischen 10 € und 5.000 € ein.
                                </div>

                                <div className="relative mb-[16px]">
                                    <input
                                        type="number"
                                        min="10"
                                        max="5000"
                                        step="1"
                                        value={customAmount}
                                        onChange={e => setCustomAmount(e.target.value === '' ? '' : Number(e.target.value))}
                                        className="w-full py-[10px] pr-[32px] pl-[14px] text-[14px] font-bold text-slate-900 dark-header-text border border-slate-400 dark:border-[#2a2a2a] rounded-[8px] outline-none bg-white dark:bg-[#161616] focus:border-slate-900 dark:focus:border-slate-500"
                                        placeholder="z.B. 100"
                                    />
                                    <span className="absolute right-[12px] top-1/2 -translate-y-1/2 text-[14px] font-bold text-slate-400">€</span>
                                </div>

                                {error && <div className="text-red-500 text-[12px] mb-[12px] text-center">{error}</div>}

                                <button
                                    onClick={() => {
                                        if (customAmount && Number.isInteger(Number(customAmount)) && Number(customAmount) >= 10) {
                                            handleBuy(Number(customAmount));
                                        } else {
                                            setError('Bitte geben Sie einen gültigen ganzen Betrag (min. 10 €) ein.');
                                        }
                                    }}
                                    disabled={buying || !customAmount || Number(customAmount) < 10}
                                    className={`w-full text-white p-[11px] rounded-[8px] text-[14px] font-bold border-none transition-all duration-200 flex items-center justify-center gap-[8px] ${
                                        buying || !customAmount || Number(customAmount) < 10
                                            ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed'
                                            : 'btn-color-hover bg-[#C8102E] cursor-pointer'
                                    }`}
                                >
                                    <CreditCard className="w-4 h-4" />
                                    {buying ? 'Weiterleitung zu Stripe...' : 'Jetzt aufladen'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
