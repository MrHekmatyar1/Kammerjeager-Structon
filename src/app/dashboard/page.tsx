'use client';

// ==========================================
// [DE] PARTNER DASHBOARD — Marktplatz
// Zeigt neue (zugewiesene) Leads, die noch nicht angenommen wurden.
// Echte Daten aus Supabase via /api/partner/leads
// ==========================================

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { getLeadPricing } from '@/lib/pricing';
import NoticeModal from '@/components/ui/NoticeModal';

interface PublicCardInfo {
    connected: boolean;
    autoCharge: boolean;
    brand: string | null;
    last4: string | null;
}

function formatEur(n: number): string {
    return `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;
}

interface Lead {
    id: number;
    plz: string;
    strasse?: string;
    hausnummer?: string;
    schaedling: string | null;
    kunde_typ: string | null;
    objekt_typ: string | null;
    befall: string | null;
    raeume: string | null;
    flaeche: string | null;
    zugang: string | null;
    zugang_beschreibung: string | null;
    created_at: string;
    status: string;
    billing_override_type?: string | null;
    billing_override_value?: number | null;
}

// Время с момента создания в читаемом формате
function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Gerade eben';
    if (mins < 60) return `Vor ${mins} Min.`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Vor ${hours} Std.`;
    return `Vor ${Math.floor(hours / 24)} Tag(en)`;
}

// Urgency: чем свежее — тем краснее
function getUrgencyColor(dateStr: string): string {
    const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (mins < 30) return '#C8102E';
    if (mins < 120) return '#f97316';
    return '#64748b';
}

// Removed local getLeadPricing

export default function DashboardMarketplace() {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [billingModel, setBillingModel] = useState<string>('commission');
    const [credits, setCredits] = useState<number>(0);
    const [savedCard, setSavedCard] = useState<PublicCardInfo | null>(null);
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [noticeModal, setNoticeModal] = useState<{ title: string; message: string } | null>(null);

    const openNoticeModal = useCallback((message: string, title = 'Hinweis') => {
        setSelectedLead(null);
        setShowRejectModal(false);
        setAgreed(false);
        setNoticeModal({ title, message });
    }, []);

    const loadLeads = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await fetch('/api/partner/leads?status=neu,unassigned');
            if (!res.ok) {
                const d = await res.json();
                if (res.status === 401) {
                    setLeads([]);
                    return;
                }
                setError(d.error || 'Fehler beim Laden.');
                return;
            }
            const { leads: data, master } = await res.json();
            setLeads(data || []);
            if (master?.billing_model) {
                setBillingModel(master.billing_model);
            }
            if (master && typeof master.credits !== 'undefined') {
                setCredits(Number(master.credits) || 0);
            }
        } catch {
            setError('Netzwerkfehler. Bitte Seite neu laden.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadLeads();
        fetch('/api/stripe/card')
            .then(r => (r.ok ? r.json() : null))
            .then(d => {
                if (d?.card) setSavedCard(d.card);
            })
            .catch(() => {});
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('taken') === 'true') {
                setNotice('Dieser Auftrag wurde bereits von einem anderen Partner angenommen.');
            }
        }
    }, [loadLeads]);

    // Синхронизируем data-modal-open на body чтобы layout мог скрывать стрелку, и блокируем фоновый скролл
    useEffect(() => {
        if (selectedLead || noticeModal) {
            document.body.setAttribute('data-modal-open', '1');
            document.body.style.overflow = 'hidden';
        } else {
            document.body.removeAttribute('data-modal-open');
            document.body.style.overflow = '';
        }
        return () => {
            document.body.removeAttribute('data-modal-open');
            document.body.style.overflow = '';
        };
    }, [selectedLead, noticeModal]);

    const handleAccept = async () => {
        if (!selectedLead || !agreed) return;
        setActionLoading(true);
        try {
            const res = await fetch('/api/leads/accept', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ leadId: selectedLead.id }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (res.status === 409) {
                    setLeads(prev => prev.filter(l => l.id !== selectedLead.id));
                    openNoticeModal(
                        data.error || 'Dieser Auftrag wurde bereits von einem anderen Partner angenommen.',
                        'Auftrag vergeben'
                    );
                    return;
                }
                openNoticeModal(
                    data.error || 'Fehler beim Annehmen.',
                    res.status === 402 ? 'Zahlungshinweis' : 'Hinweis'
                );
                return;
            }

            // Убираем из списка
            setLeads(prev => prev.filter(l => l.id !== selectedLead.id));
            if (data.payment?.creditsDeducted > 0) {
                setCredits(prev => Math.round((prev - data.payment.creditsDeducted) * 100) / 100);
            }
            if (data.payment?.cardCharged > 0 && data.payment?.creditsDeducted > 0) {
                openNoticeModal(
                    `${formatEur(data.payment.creditsDeducted)} Guthaben + ${formatEur(data.payment.cardCharged)} wurden automatisch per Karte (•••• ${data.payment.cardLast4 || ''}) abgebucht. Sie finden den Auftrag unter „Meine Aufträge“.`,
                    'Auftrag angenommen'
                );
            } else if (data.payment?.cardCharged > 0) {
                openNoticeModal(
                    `${formatEur(data.payment.cardCharged)} wurden automatisch von Ihrer hinterlegten Karte (•••• ${data.payment.cardLast4 || ''}) abgebucht. Sie finden den Auftrag unter „Meine Aufträge“.`,
                    'Auftrag angenommen'
                );
            } else if (data.payment?.creditsDeducted > 0) {
                openNoticeModal(
                    `${formatEur(data.payment.creditsDeducted)} wurden von Ihrem Guthaben abgebucht. Sie finden den Auftrag unter „Meine Aufträge“.`,
                    'Auftrag angenommen'
                );
            } else {
                openNoticeModal(
                    'Sie finden den Auftrag ab sofort unter „Meine Aufträge“.',
                    'Auftrag angenommen'
                );
            }
        } catch {
            openNoticeModal('Netzwerkfehler. Bitte versuchen Sie es erneut.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReject = async () => {
        if (!selectedLead) return;
        setActionLoading(true);
        try {
            const res = await fetch('/api/leads/reject', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ leadId: selectedLead.id, reason: rejectReason }),
            });
            const data = await res.json();
            if (!res.ok) {
                openNoticeModal(data.error || 'Fehler beim Ablehnen.');
                return;
            }

            setLeads(prev => prev.filter(l => l.id !== selectedLead.id));
            setSelectedLead(null);
            setShowRejectModal(false);
            setRejectReason('');
        } catch {
            openNoticeModal('Netzwerkfehler. Bitte versuchen Sie es erneut.');
        } finally {
            setActionLoading(false);
        }
    };

    // ─── Loading State ─────────────────────────────────────────────────────
    if (loading) return (
        <div>
            <h1 className="font-heading text-[2.5rem] font-black uppercase mb-[8px] text-slate-900 dark-header-text leading-none">
                Neue Aufträge
            </h1>
            <p className="text-slate-500 dark-subtext text-[15px] mb-[32px]">Lädt Aufträge<span className="loading-dots"><span></span><span></span><span></span></span></p>
            <div className="grid gap-[16px]">
                {[1, 2].map(i => (
                    <div key={i} className="animate-pulse bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[12px] p-[24px] h-[100px]">
                        <div className="bg-slate-200 dark:bg-[#2a2a2a] h-[16px] w-[60%] rounded-[4px] mb-[12px]" />
                        <div className="bg-slate-200 dark:bg-[#2a2a2a] h-[12px] w-[40%] rounded-[4px]" />
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <div>
            {/* Header */}
            <div className="flex justify-between items-start mb-[32px] flex-wrap gap-[12px]">
                <div>
                    <h1 className="font-heading text-[2.5rem] font-black uppercase mb-[8px] text-slate-900 dark-header-text leading-none">
                        Neue Aufträge
                    </h1>
                    <p className="text-slate-500 dark-subtext text-[15px] m-0">
                        Verfügbare Aufträge in Ihrem Einsatzgebiet – wer zuerst annimmt, erhält den Auftrag.
                    </p>
                </div>
                <div className="flex items-center gap-[12px]">
                    {leads.length > 0 && (
                        <span className="bg-[#C8102E] border-none text-white text-[13px] font-bold py-[5px] px-[13px] rounded-[20px]">
                            {leads.length} Neu
                        </span>
                    )}
                    <button
                        onClick={loadLeads}
                        className="bg-slate-600 dark:bg-slate-700 text-white border border-transparent hover:bg-slate-100 dark:hover:bg-[#2a2a2a] hover:text-slate-600 dark:hover:text-white px-[17px] py-[9px] rounded-lg text-[13px] font-semibold transition-colors"
                    >
                        ↻ Aktualisieren
                    </button>
                </div>
            </div>

            {/* Notice (e.g. lead already taken by another partner) */}
            {notice && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-300 px-[16px] py-[12px] rounded-[8px] mb-[24px] text-[14px] flex items-center justify-between gap-[12px]">
                    <span>{notice}</span>
                    <button onClick={() => setNotice('')} className="bg-transparent border-none text-inherit font-bold cursor-pointer p-0 text-[18px] leading-none">×</button>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 px-[16px] py-[12px] rounded-[8px] mb-[24px] text-[14px]">
                    {error}
                </div>
            )}

            {/* Empty state */}
            {!error && leads.length === 0 && (
                <div className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[16px] px-[32px] py-[64px] text-center shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
                    <h3 className="font-heading text-[22px] font-black uppercase text-slate-900 dark-header-text mb-[8px]">
                        Keine neuen Aufträge
                    </h3>
                    <p className="text-slate-500 dark-subtext text-[14px] m-0">
                        Aktuell liegen keine neuen Aufträge in Ihrem Einsatzgebiet vor.<br />
                        Sie werden per E-Mail & Telegram benachrichtigt, sobald ein neuer Auftrag eingeht.
                    </p>
                </div>
            )}

            {/* Lead cards */}
            <div className="grid gap-[16px]">
                {leads.map(lead => (
                    <div key={lead.id} className="bg-white dark:bg-[#111111] border border-slate-400 dark:border-[#2a2a2a] rounded-[12px] p-[20px] flex items-center justify-between shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition-shadow flex-wrap gap-[16px]">
                        <div className="flex-1 min-w-[220px]">
                            <div className="flex items-center gap-[8px] mb-[6px] flex-wrap">
                                <span className="bg-[#C8102E] text-white text-[11px] font-bold py-[3px] px-[9px] rounded-[4px] uppercase tracking-[0.05em]">Neu</span>
                                <span className="text-[12px] font-semibold" style={{ color: getUrgencyColor(lead.created_at) }}>
                                    {timeAgo(lead.created_at)}
                                </span>
                                {lead.kunde_typ && (
                                    <span className="bg-slate-600 text-white text-[11px] font-semibold py-[3px] px-[9px] rounded-[4px]">
                                        {lead.kunde_typ}
                                    </span>
                                )}
                            </div>
                            <h3 className="text-[18px] font-bold text-slate-900 dark-header-text mb-[4px]">
                                {lead.schaedling || 'Schädling unbekannt'} · {lead.plz}
                            </h3>
                            <div className="text-slate-500 dark-subtext text-[13px] flex gap-[8px] flex-wrap items-center">
                                {lead.objekt_typ && <span>{lead.objekt_typ}</span>}
                                {lead.objekt_typ && lead.raeume && <span>·</span>}
                                {lead.raeume && <span>{lead.raeume} Räume</span>}
                                {(lead.objekt_typ || lead.raeume) && lead.befall && <span>·</span>}
                                {lead.befall && <span>{lead.befall}</span>}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '10px' }}>
                                {getLeadPricing(lead.schaedling, billingModel, lead.billing_override_type, lead.billing_override_value).label}: <strong>{getLeadPricing(lead.schaedling, billingModel, lead.billing_override_type, lead.billing_override_value).value}</strong>
                            </div>
                            <button
                                onClick={() => { setSelectedLead(lead); setAgreed(false); setShowRejectModal(false); }}
                                className="bg-slate-900 text-white border border-transparent hover:bg-white hover:text-slate-900 hover:border-slate-900 px-[22px] py-[10px] rounded-lg text-[14px] font-semibold transition-colors whitespace-nowrap"
                            >
                                Auftrag ansehen →
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Modal: Lead Detail / Accept ──────────────────────────────── */}
            {selectedLead && !showRejectModal && (
                <div className="fixed top-[68px] inset-x-0 bottom-0 h-[calc(100dvh-68px)] bg-slate-900/30 dark:bg-black/50 flex items-center justify-center z-[1000] px-[16px] py-[16px] box-border backdrop-blur-sm">
                    <div className="no-scrollbar bg-white dark:bg-[#111111] w-full max-w-[440px] rounded-[14px] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.25)] max-h-[calc(100dvh-68px-32px)] overflow-y-auto border border-transparent dark:border-[#2a2a2a]">

                        {/* Modal Header */}
                        <div className="px-[16px] py-[12px] border-b border-slate-200 dark:border-[#2a2a2a] flex justify-between items-center bg-white dark:bg-[#111111]">
                            <div>
                                <div className="font-heading font-black uppercase text-slate-900 dark-header-text tracking-tight" style={{ fontSize: '19px', lineHeight: 1.1, margin: 0 }}>
                                    Auftragsdetails
                                </div>
                                <div className="text-slate-500 dark-subtext" style={{ fontSize: '12px', lineHeight: 1.35, marginTop: '3px' }}>
                                    {selectedLead.schaedling} · PLZ {selectedLead.plz} · {timeAgo(selectedLead.created_at)}
                                </div>
                            </div>
                            <button onClick={() => setSelectedLead(null)} className="bg-transparent border-none text-[20px] cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 leading-none p-[4px]">×</button>
                        </div>

                        {/* Lead Details */}
                        <div className="px-[16px] py-[12px] bg-slate-50 dark:bg-[#161616] border-b border-slate-200 dark:border-[#2a2a2a]">
                            <div className="grid grid-cols-2 gap-[7px]">
                                {[
                                    { label: 'Schädling', value: selectedLead.schaedling },
                                    { label: 'PLZ', value: selectedLead.plz },
                                    { label: 'Kundentyp', value: selectedLead.kunde_typ },
                                    { label: 'Objekt', value: selectedLead.objekt_typ },
                                    { label: 'Befall', value: selectedLead.befall },
                                    { label: 'Räume', value: selectedLead.raeume },
                                    { label: 'Fläche', value: selectedLead.flaeche },
                                    { label: 'Zugang', value: selectedLead.zugang },
                                ].filter(f => f.value).map(f => (
                                    <div key={f.label} className="bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[7px] px-[10px] py-[7px]">
                                        <div className="text-[10px] text-slate-400 dark-subtext font-bold uppercase tracking-[0.05em] mb-[1px]">{f.label}</div>
                                        <div className="text-[14px] text-slate-900 dark-header-text font-semibold leading-snug">{f.value}</div>
                                    </div>
                                ))}
                            </div>
                            {selectedLead.zugang_beschreibung && (
                                <div className="mt-[7px] bg-white dark:bg-[#111111] border border-slate-300 dark:border-[#2a2a2a] rounded-[7px] px-[10px] py-[7px]">
                                    <div className="text-[10px] text-slate-400 dark-subtext font-bold uppercase mb-[1px]">Zugangsbeschreibung</div>
                                    <div className="text-[14px] text-slate-900 dark-header-text leading-snug">{selectedLead.zugang_beschreibung}</div>
                                </div>
                            )}
                        </div>

                        {/* Legal agreement */}
                        <div className="px-[16px] py-[12px] border-b border-slate-200 dark:border-[#2a2a2a] bg-white dark:bg-[#111111]">
                            <div className="bg-white dark:bg-[#161616] border border-slate-300 dark:border-[#2a2a2a] rounded-[7px] px-[12px] py-[10px] mb-[10px]">
                                <div className="text-[13px] font-bold text-slate-900 dark-header-text mb-[4px]">Rechtliche Vereinbarung</div>
                                <div className="text-[13px] text-slate-600 dark-subtext leading-[1.45]">
                                    Durch Annahme verpflichten Sie sich, im Falle einer prozentualen Provision die Abrechnung zwingend über die <strong>Stripe-Zahlungsfunktion</strong> des Portals abzuwickeln, damit unsere Provision automatisch einbehalten wird.
                                    Bei Barzahlungen unter Umgehung des Systems oder Falschangaben wird eine <strong>Vertragsstrafe von 280 € + entgangene Provision</strong> fällig.
                                </div>
                            </div>
                            {(() => {
                                const modalPricing = getLeadPricing(
                                    selectedLead.schaedling,
                                    billingModel,
                                    selectedLead.billing_override_type,
                                    selectedLead.billing_override_value
                                );
                                if (modalPricing.type !== 'fixed') return null;
                                const price = modalPricing.numericValue;
                                const usable = Math.max(0, credits);
                                const remaining = Math.max(0, Math.round((price - usable) * 100) / 100);
                                const canAutoCard = Boolean(savedCard?.connected && savedCard?.autoCharge);

                                if (remaining === 0) {
                                    return (
                                        <div className="text-[12px] text-slate-600 dark-subtext bg-slate-50 dark:bg-[#161616] border border-slate-200 dark:border-[#2a2a2a] rounded-[7px] px-[10px] py-[7px] mb-[10px]">
                                            Gebühr bei Annahme: <strong className="text-slate-900 dark-header-text">{formatEur(price)}</strong> (vom Plattform-Guthaben)
                                        </div>
                                    );
                                }
                                if (canAutoCard) {
                                    return (
                                        <div className="text-[12px] text-slate-600 dark-subtext bg-slate-50 dark:bg-[#161616] border border-slate-200 dark:border-[#2a2a2a] rounded-[7px] px-[10px] py-[7px] mb-[10px]">
                                            Gebühr bei Annahme: <strong className="text-slate-900 dark-header-text">{formatEur(price)}</strong>{' '}
                                            {usable > 0
                                                ? `(${formatEur(usable)} Guthaben + ${formatEur(remaining)} automatisch per Karte •••• ${savedCard?.last4 || ''})`
                                                : `(automatische Abbuchung per Karte •••• ${savedCard?.last4 || ''})`}
                                        </div>
                                    );
                                }
                                return (
                                    <div className="text-[12px] text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900 rounded-[7px] px-[10px] py-[7px] mb-[10px]">
                                        Nicht genügend Guthaben ({formatEur(usable)} / {formatEur(price)}).{' '}
                                        <Link href="/dashboard/billing" className="font-bold underline text-inherit">
                                            Karte verbinden oder Guthaben aufladen →
                                        </Link>
                                    </div>
                                );
                            })()}
                            <label className="flex items-start gap-[8px] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={agreed}
                                    onChange={e => setAgreed(e.target.checked)}
                                    className="mt-[2px] w-[14px] h-[14px] accent-[#C8102E] shrink-0"
                                />
                                <span className="text-[11.5px] text-slate-900 dark-header-text font-medium leading-[1.4]">
                                    Ich akzeptiere die Bedingungen und bestätige, Provisions-Leads korrekt über Stripe abzurechnen.
                                </span>
                            </label>
                        </div>

                        {/* Action buttons */}
                        <div className="px-[16px] py-[11px] flex gap-[8px] justify-end bg-white dark:bg-[#111111]">
                            <button
                                onClick={() => setShowRejectModal(true)}
                                disabled={actionLoading}
                                className="bg-white dark:bg-[#161616] text-slate-500 dark-header-text border border-slate-200 dark:border-[#2a2a2a] hover:bg-slate-500 dark:hover:bg-slate-700 hover:text-white dark:hover:text-white hover:border-slate-500 px-[15px] py-[7px] rounded-lg text-[13px] font-semibold transition-all duration-300 ease-in-out cursor-pointer"
                            >
                                Ablehnen
                            </button>
                            <button
                                disabled={!agreed || actionLoading}
                                onClick={handleAccept}
                                className="btn-color-hover bg-[#C8102E] text-white border border-transparent px-[18px] py-[7px] rounded-lg text-[13px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Wird verarbeitet...' : 'Auftrag annehmen'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Modal: Reject Reason ─────────────────────────────────────── */}
            {selectedLead && showRejectModal && (
                <div className="fixed top-[68px] inset-x-0 bottom-0 h-[calc(100dvh-68px)] bg-slate-900/30 dark:bg-black/50 flex items-center justify-center z-[1001] px-[16px] py-[16px] box-border backdrop-blur-sm">
                    <div className="no-scrollbar bg-white dark:bg-[#111111] w-full max-w-[380px] rounded-[14px] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.25)] max-h-[calc(100dvh-68px-32px)] overflow-y-auto border border-transparent dark:border-[#2a2a2a]">
                        <div className="px-[16px] py-[12px] border-b border-slate-200 dark:border-[#2a2a2a]">
                            <div className="font-heading font-black uppercase text-slate-900 dark-header-text tracking-tight" style={{ fontSize: '19px', lineHeight: 1.1, margin: 0 }}>
                                Auftrag ablehnen
                            </div>
                        </div>
                        <div className="px-[16px] py-[12px]">
                            <label className="block text-[13px] text-slate-600 dark-header-text font-semibold mb-[6px]">
                                Grund (optional)
                            </label>
                            <select
                                value={rejectReason}
                                onChange={e => setRejectReason(e.target.value)}
                                className="w-full px-[12px] py-[8px] border border-slate-300 dark:border-[#2a2a2a] rounded-[7px] text-[13px] font-sans outline-none mb-[14px] bg-white dark:bg-[#161616] text-slate-900 dark-header-text focus:border-slate-400 dark:focus:border-slate-500"
                            >
                                <option value="">Kein Grund angeben</option>
                                <option value="Keine Kapazität">Keine Kapazität</option>
                                <option value="Zu weit entfernt">Zu weit entfernt</option>
                                <option value="Nicht meine Spezialisierung">Nicht meine Spezialisierung</option>
                                <option value="Urlaub / Krankheit">Urlaub / Krankheit</option>
                            </select>
                            <div className="flex gap-[8px] justify-end">
                                <button
                                    onClick={() => setShowRejectModal(false)}
                                    disabled={actionLoading}
                                    className="bg-white dark:bg-[#161616] text-slate-500 dark-header-text border border-slate-200 dark:border-[#2a2a2a] hover:bg-slate-500 dark:hover:bg-slate-700 hover:text-white dark:hover:text-white hover:border-slate-500 px-[15px] py-[7px] rounded-lg text-[13px] font-semibold transition-all duration-300 ease-in-out cursor-pointer"
                                >
                                    Zurück
                                </button>
                                <button
                                    onClick={handleReject}
                                    disabled={actionLoading}
                                    className="bg-slate-900 dark:bg-slate-700 text-white border border-transparent hover:bg-slate-800 dark:hover:bg-slate-600 px-[18px] py-[7px] rounded-lg text-[13px] font-bold transition-all duration-300 ease-in-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading ? 'Wird verarbeitet...' : 'Ablehnen bestätigen'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <NoticeModal
                open={Boolean(noticeModal)}
                title={noticeModal?.title}
                message={noticeModal?.message || ''}
                onClose={() => setNoticeModal(null)}
            />
        </div>
    );
}
