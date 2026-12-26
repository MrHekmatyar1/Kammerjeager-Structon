'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CreditCard, AlertCircle, CheckCircle2, Settings, ShieldCheck, Trash2, RefreshCw } from 'lucide-react';

const PRESET_AMOUNTS = [50, 100, 250];

interface PublicCardInfo {
    connected: boolean;
    autoCharge: boolean;
    brand: string | null;
    last4: string | null;
    expMonth: number | null;
    expYear: number | null;
}

function formatBrand(brand: string | null): string {
    if (!brand) return 'Karte';
    const map: Record<string, string> = {
        visa: 'Visa',
        mastercard: 'Mastercard',
        amex: 'American Express',
        discover: 'Discover',
        diners: 'Diners Club',
        jcb: 'JCB',
        unionpay: 'UnionPay',
    };
    return map[brand.toLowerCase()] || brand.toUpperCase();
}

function formatCardFailReason(reason: string | null): string {
    switch (reason) {
        case 'authentication_required':
            return 'Ihre Bank verlangt eine 3D-Secure-Freigabe. Bitte hinterlegen Sie Ihre Karte erneut oder laden Sie Guthaben auf.';
        case 'insufficient_funds':
            return 'Kartenzahlung abgelehnt (nicht genügend Deckung). Bitte nutzen Sie eine andere Karte oder laden Sie Guthaben auf.';
        case 'expired_card':
            return 'Ihre hinterlegte Karte ist abgelaufen. Bitte aktualisieren Sie Ihre Karte oder laden Sie Guthaben auf.';
        default:
            return 'Die automatische Abbuchung Ihrer Karte ist fehlgeschlagen. Bitte prüfen Sie Ihre Karte oder laden Sie Guthaben auf.';
    }
}

export default function DashboardBilling() {
    const [buying, setBuying] = useState(false);
    const [cardLoading, setCardLoading] = useState(true);
    const [cardActionLoading, setCardActionLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
    const [credits, setCredits] = useState<number>(0);
    const [billingModel, setBillingModel] = useState<string>('commission');
    const [customAmount, setCustomAmount] = useState<number | ''>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
    const [card, setCard] = useState<PublicCardInfo>({
        connected: false,
        autoCharge: false,
        brand: null,
        last4: null,
        expMonth: null,
        expYear: null,
    });

    useEffect(() => {
        let setupSessionId: string | null = null;

        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const cardSetup = params.get('card_setup');
            const sessionId = params.get('session_id');
            const errParam = params.get('error');

            if (cardSetup === 'success') {
                setupSessionId = sessionId;
                setNotice({
                    type: 'success',
                    text: 'Ihre Karte wurde erfolgreich über Stripe hinterlegt. Die automatische Abbuchung ist jetzt aktiv.',
                });
            } else if (cardSetup === 'canceled') {
                setNotice({
                    type: 'info',
                    text: 'Karten-Einrichtung abgebrochen. Es wurde keine Karte gespeichert.',
                });
            } else if (params.get('success') === 'true') {
                setNotice({
                    type: 'success',
                    text: 'Zahlung erfolgreich! Ihr Guthaben wurde Ihrem Konto gutgeschrieben.',
                });
            } else if (params.get('canceled') === 'true') {
                setNotice({
                    type: 'info',
                    text: 'Aufladung abgebrochen. Es wurde nichts abgebucht.',
                });
            } else if (errParam === 'insufficient_funds') {
                setNotice({
                    type: 'error',
                    text: 'Nicht genügend Guthaben für diesen Auftrag. Laden Sie Ihr Konto auf oder hinterlegen Sie eine Karte für die automatische Abbuchung.',
                });
            } else if (errParam === 'card_failed') {
                setNotice({
                    type: 'error',
                    text: formatCardFailReason(params.get('reason')),
                });
            }

            if (params.toString()) {
                window.history.replaceState({}, '', '/dashboard/billing');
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

        const fetchCard = async () => {
            try {
                const url = setupSessionId
                    ? `/api/stripe/card?session_id=${encodeURIComponent(setupSessionId)}`
                    : '/api/stripe/card';
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    if (data.card) {
                        setCard(data.card);
                    }
                    if (setupSessionId && data.synced === false && data.syncError) {
                        setNotice({ type: 'error', text: data.syncError });
                    }
                }
            } catch (err) {
                console.error('[billing] Failed to load saved card:', err);
            } finally {
                setCardLoading(false);
            }
        };

        fetchAccount();
        fetchCard();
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

    const handleConnectCard = async () => {
        try {
            setCardActionLoading(true);
            setError('');
            const res = await fetch('/api/stripe/setup-card', { method: 'POST' });
            const data = await res.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Karten-Einrichtung konnte nicht gestartet werden.');
            }
        } catch (err: any) {
            setError(err.message || 'Fehler bei der Verbindung zu Stripe.');
            setCardActionLoading(false);
        }
    };

    const handleToggleAutoCharge = async () => {
        try {
            setCardActionLoading(true);
            setError('');
            const nextState = !card.autoCharge;
            const res = await fetch('/api/stripe/card', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ autoCharge: nextState }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Einstellung konnte nicht gespeichert werden.');
            }
            setCard(data.card);
            setNotice({
                type: 'info',
                text: nextState
                    ? 'Automatische Abbuchung wurde wieder aktiviert.'
                    : 'Automatische Abbuchung wurde pausiert. Aufträge werden nur noch über Ihr Guthaben abgerechnet.',
            });
        } catch (err: any) {
            setError(err.message || 'Fehler beim Speichern.');
        } finally {
            setCardActionLoading(false);
        }
    };

    const handleRemoveCard = async () => {
        try {
            setConfirmRemoveOpen(false);
            setCardActionLoading(true);
            setError('');
            const res = await fetch('/api/stripe/card', { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Karte konnte nicht entfernt werden.');
            }
            setCard(data.card);
            setNotice({
                type: 'info',
                text: 'Ihre hinterlegte Karte wurde entfernt.',
            });
        } catch (err: any) {
            setError(err.message || 'Fehler beim Entfernen der Karte.');
        } finally {
            setCardActionLoading(false);
        }
    };

    const isPayPerLead = billingModel === 'pay_per_lead';

    return (
        <div>
            <h1 className="font-heading text-[2.5rem] font-black uppercase mb-[8px] text-slate-900 dark-header-text leading-none">
                Abrechnung
            </h1>
            <p className="text-slate-500 dark-subtext text-[15px] mb-[28px]">
                Verwalten Sie Ihre automatische Kartenzahlung, Ihr Guthaben und Ihr aktives Abrechnungsmodell.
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

            {/* Saved Card / Automatic Lead Charging via Stripe */}
            <div className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[12px] p-[24px] mb-[24px] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.08)]">
                <div className="flex items-start justify-between gap-[16px] flex-wrap mb-[14px]">
                    <div>
                        <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-slate-400 dark-subtext mb-[6px]">
                            Automatische Abbuchung (Stripe)
                        </div>
                        <div className="text-[20px] font-black text-slate-900 dark-header-text leading-tight">
                            Hinterlegte Zahlungskarte
                        </div>
                    </div>
                    {!cardLoading && (
                        <span
                            className={`text-[12px] font-bold px-[11px] py-[4px] rounded-full border ${
                                card.connected && card.autoCharge
                                    ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-400 border-green-200 dark:border-green-900'
                                    : card.connected
                                        ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900'
                                        : 'bg-slate-100 dark:bg-[#1a1a1a] text-slate-600 dark-subtext border-slate-300 dark:border-[#2a2a2a]'
                            }`}
                        >
                            {card.connected
                                ? (card.autoCharge ? 'Auto-Abbuchung aktiv' : 'Pausiert')
                                : 'Keine Karte hinterlegt'}
                        </span>
                    )}
                </div>

                {cardLoading ? (
                    <div className="text-[13px] text-slate-400 dark-subtext py-[8px]">
                        Zahlungsmittel wird geladen...
                    </div>
                ) : card.connected ? (
                    <div className="grid gap-[16px]">
                        <div className="bg-slate-50 dark:bg-[#161616] border border-slate-200 dark:border-[#2a2a2a] rounded-[10px] px-[16px] py-[14px] flex items-center justify-between gap-[16px] flex-wrap">
                            <div className="flex items-center gap-[12px]">
                                <div className="w-[40px] h-[40px] rounded-[8px] bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] flex items-center justify-center text-slate-700 dark-header-text shrink-0">
                                    <CreditCard className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-[15px] font-bold text-slate-900 dark-header-text">
                                        {formatBrand(card.brand)} · •••• {card.last4}
                                    </div>
                                    <div className="text-[12px] text-slate-500 dark-subtext">
                                        {card.expMonth && card.expYear
                                            ? `Gültig bis ${String(card.expMonth).padStart(2, '0')}/${card.expYear}`
                                            : 'Gespeichert über Stripe'}
                                    </div>
                                </div>
                            </div>

                            <label className="flex items-center gap-[10px] cursor-pointer select-none">
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={card.autoCharge}
                                        disabled={cardActionLoading}
                                        onChange={handleToggleAutoCharge}
                                    />
                                    <div className={`w-[44px] h-[22px] rounded-full transition-colors duration-200 ${card.autoCharge ? 'bg-[#C8102E]' : 'bg-slate-300 dark:bg-slate-600'}`} />
                                    <div
                                        className="absolute top-[2px] w-[18px] h-[18px] rounded-full bg-white shadow transition-all duration-200"
                                        style={{ left: card.autoCharge ? '24px' : '2px' }}
                                    />
                                </div>
                                <span className="text-[13px] font-semibold text-slate-700 dark-header-text">
                                    {card.autoCharge ? 'Automatisch abbuchen' : 'Pausiert'}
                                </span>
                            </label>
                        </div>

                        <div className="text-[13px] text-slate-500 dark-subtext leading-[1.6]">
                            Bei Annahme eines Fixpreis-Auftrags (oder Abschluss eines Provisions-Auftrags) wird zuerst vorhandenes Plattform-Guthaben genutzt. Reicht das Guthaben nicht aus, wird der offene Betrag automatisch von dieser Karte über Stripe abgebucht.
                        </div>

                        <div className="flex items-center gap-[10px] flex-wrap">
                            <button
                                type="button"
                                disabled={cardActionLoading}
                                onClick={handleConnectCard}
                                className="bg-white dark:bg-[#161616] text-slate-900 dark-header-text border border-slate-300 dark:border-[#2a2a2a] hover:bg-slate-50 dark:hover:bg-[#222222] px-[14px] py-[9px] rounded-[8px] text-[13px] font-semibold cursor-pointer flex items-center gap-[7px] transition-colors disabled:opacity-50"
                            >
                                <RefreshCw className="w-4 h-4" />
                                Karte ändern
                            </button>
                            <button
                                type="button"
                                disabled={cardActionLoading}
                                onClick={() => setConfirmRemoveOpen(true)}
                                className="bg-white dark:bg-[#161616] text-slate-500 dark-subtext border border-slate-200 dark:border-[#2a2a2a] hover:text-red-600 hover:border-red-300 dark:hover:text-red-400 px-[14px] py-[9px] rounded-[8px] text-[13px] font-semibold cursor-pointer flex items-center gap-[7px] transition-colors disabled:opacity-50"
                            >
                                <Trash2 className="w-4 h-4" />
                                Karte entfernen
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-between gap-[20px] flex-wrap">
                        <div className="flex-1 min-w-[260px]">
                            <div className="text-[13px] text-slate-500 dark-subtext leading-[1.6] mb-[10px]">
                                Verbinden Sie einmalig Ihre Kredit- oder Debitkarte sicher über Stripe. Sobald Sie einen Auftrag annehmen, wird die Gebühr automatisch abgebucht – ohne vorheriges manuelles Aufladen.
                            </div>
                            <div className="flex items-center gap-[6px] text-[12px] text-slate-400 dark-subtext">
                                <ShieldCheck className="w-4 h-4 shrink-0 text-slate-500" />
                                <span>Kartendaten werden ausschließlich verschlüsselt bei Stripe gespeichert (3D-Secure / PCI-DSS).</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            disabled={cardActionLoading}
                            onClick={handleConnectCard}
                            className="btn-color-hover bg-[#C8102E] text-white border-none px-[20px] py-[12px] rounded-[8px] text-[14px] font-bold cursor-pointer flex items-center justify-center gap-[8px] whitespace-nowrap disabled:opacity-50"
                        >
                            <CreditCard className="w-4 h-4" />
                            {cardActionLoading ? 'Weiterleitung zu Stripe...' : 'Karte über Stripe verbinden'}
                        </button>
                    </div>
                )}
            </div>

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
                            Optionales Prepaid-Guthaben über Stripe (Karte oder PayPal). Vorhandenes Guthaben wird immer vor Ihrer hinterlegten Karte genutzt.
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
                            className="w-full bg-slate-900 dark:bg-slate-800 text-white border border-transparent hover:bg-slate-800 dark:hover:bg-slate-700 p-[12px] rounded-[8px] text-[14px] font-bold cursor-pointer flex items-center justify-center gap-[8px] transition-colors"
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
                            {loading ? '…' : isPayPerLead ? 'Fixpreis pro Lead' : 'Provision (20 %)'}
                        </div>
                        <div className="text-[13px] text-slate-500 dark-subtext leading-[1.6] mb-[20px]">
                            {isPayPerLead
                                ? 'Sie zahlen einen festen Betrag pro angenommenem Auftrag – automatisch über Guthaben oder Ihre hinterlegte Karte.'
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
                Zahlungsbelege für Aufladungen und automatische Kartenabbuchungen werden direkt über Stripe an Ihre hinterlegte E-Mail-Adresse gesendet. Bei Fragen zur Abrechnung wenden Sie sich jederzeit an{' '}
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

            {confirmRemoveOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => setConfirmRemoveOpen(false)}
                    className="fixed top-[68px] inset-x-0 bottom-0 h-[calc(100dvh-68px)] bg-slate-900/35 dark:bg-black/55 flex items-center justify-center z-[1100] px-[16px] py-[16px] box-border backdrop-blur-sm"
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        className="relative w-full max-w-[390px] bg-slate-100 dark:bg-[#1a1a1a] border border-slate-300 dark:border-[#2e2e2e] rounded-[14px] shadow-[0_24px_60px_rgba(0,0,0,0.22)] px-[22px] py-[20px]"
                    >
                        <button
                            type="button"
                            onClick={() => setConfirmRemoveOpen(false)}
                            aria-label="Schließen"
                            className="absolute top-[12px] right-[12px] w-[28px] h-[28px] rounded-full bg-transparent border-none text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer flex items-center justify-center transition-colors p-0"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                        </button>
                        <div className="font-heading font-black uppercase text-slate-900 dark-header-text tracking-tight pr-[28px]" style={{ fontSize: '19px', lineHeight: 1.15, marginBottom: '8px' }}>
                            Karte entfernen
                        </div>
                        <div className="text-slate-700 dark-subtext mb-[16px]" style={{ fontSize: '13.5px', lineHeight: 1.55 }}>
                            Möchten Sie Ihre hinterlegte Karte wirklich entfernen? Die automatische Abbuchung wird dadurch deaktiviert.
                        </div>
                        <div className="flex justify-end gap-[8px]">
                            <button
                                type="button"
                                onClick={() => setConfirmRemoveOpen(false)}
                                className="bg-white dark:bg-[#111111] text-slate-600 dark-header-text border border-slate-300 dark:border-[#2e2e2e] px-[14px] py-[7px] rounded-lg text-[13px] font-semibold cursor-pointer"
                            >
                                Abbrechen
                            </button>
                            <button
                                type="button"
                                onClick={handleRemoveCard}
                                disabled={cardActionLoading}
                                className="btn-color-hover bg-[#C8102E] text-white border-none px-[16px] py-[7px] rounded-lg text-[13px] font-bold cursor-pointer disabled:opacity-50"
                            >
                                Entfernen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
