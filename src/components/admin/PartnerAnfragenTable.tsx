'use client';

import React, { useState } from 'react';
import { approvePartnerAnfrage, rejectPartnerAnfrage } from '@/app/admin/actions';
import { CheckCircle, XCircle, FileText, ExternalLink, ShieldCheck, Clock, Mail, Phone, MapPin, MessageCircle, Send } from 'lucide-react';
import type { DeliveryReport } from '@/lib/partnerNotifications';

type Filter = 'neu' | 'geprueft' | 'abgelehnt' | 'alle';

const FILTERS: { id: Filter; label: string }[] = [
    { id: 'neu', label: 'Zu prüfen' },
    { id: 'geprueft', label: 'Geprüft' },
    { id: 'abgelehnt', label: 'Abgelehnt' },
    { id: 'alle', label: 'Alle' },
];

function formatDeliverySummary(d: DeliveryReport): string[] {
    const parts: string[] = [];
    if (d.email === 'sent') parts.push('E-Mail gesendet');
    else if (d.email === 'fallback') parts.push('E-Mail (Resend nicht konfiguriert)');
    else if (d.email === 'failed') parts.push('E-Mail fehlgeschlagen');

    if (d.telegram === 'sent') parts.push('Telegram gesendet');
    else if (d.telegram === 'failed') parts.push('Telegram fehlgeschlagen');

    if (d.whatsapp === 'sent') parts.push('WhatsApp gesendet');
    else if (d.whatsapp === 'not_configured') parts.push('WhatsApp bereit (Manuell-Link)');
    else if (d.whatsapp === 'failed') parts.push('WhatsApp fehlgeschlagen');

    return parts;
}

export default function PartnerAnfragenTable({ initialRows }: { initialRows: any[] }) {
    const [rows, setRows] = useState(initialRows);
    const [filter, setFilter] = useState<Filter>('neu');
    const [busyId, setBusyId] = useState<string | number | null>(null);
    const [lastDelivery, setLastDelivery] = useState<{ label: string; report: DeliveryReport } | null>(null);

    const visible = rows.filter(r => filter === 'alle' || (r.status || 'neu') === filter);
    const count = (f: Filter) => rows.filter(r => f === 'alle' || (r.status || 'neu') === f).length;

    const setStatus = (id: string | number, status: string) =>
        setRows(prev => prev.map(r => (r.id === id ? { ...r, status } : r)));

    const handleApprove = async (r: any) => {
        if (!confirm(`Alle drei Nachweise von ${r.firma || r.name} geprüft? Der Partner wird freigeschaltet und auf allen angegebenen Kanälen benachrichtigt.`)) return;
        setBusyId(r.id);
        try {
            const res = await approvePartnerAnfrage(r.id);
            setStatus(r.id, 'geprueft');
            if (res?.delivery) {
                setLastDelivery({ label: `${r.firma || r.name} freigeschaltet`, report: res.delivery });
            }
        } catch {
            alert('Fehler beim Freischalten.');
        } finally {
            setBusyId(null);
        }
    };

    const handleReject = async (r: any) => {
        const reason = prompt(`Optionaler Hinweis / Grund für die Ablehnung von ${r.firma || r.name} (leer lassen für Standardtext):`, '');
        if (reason === null) return;
        setBusyId(r.id);
        try {
            const res = await rejectPartnerAnfrage(r.id, reason || undefined);
            setStatus(r.id, 'abgelehnt');
            if (res?.delivery) {
                setLastDelivery({ label: `${r.firma || r.name} abgelehnt`, report: res.delivery });
            }
        } catch {
            alert('Fehler beim Ablehnen.');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div>
            {/* Delivery feedback bar after approve/reject */}
            {lastDelivery && (
                <div className="mb-6 bg-[#161616] border border-[#2a2a2a] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm text-slate-200">
                        <strong className="text-white">{lastDelivery.label}:</strong>{' '}
                        <span className="text-slate-400">
                            {formatDeliverySummary(lastDelivery.report).join(' · ') || 'Keine Benachrichtigungskanäle hinterlegt'}
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        {lastDelivery.report.waLink && lastDelivery.report.whatsapp !== 'sent' && (
                            <a
                                href={lastDelivery.report.waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-green-600 hover:bg-green-700 text-white no-underline transition-colors"
                            >
                                <MessageCircle size={14} /> Per WhatsApp senden
                            </a>
                        )}
                        <button
                            onClick={() => setLastDelivery(null)}
                            className="bg-transparent border-none text-slate-400 hover:text-white cursor-pointer text-base leading-none p-1"
                        >
                            ×
                        </button>
                    </div>
                </div>
            )}

            {/* Filter tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
                {FILTERS.map(f => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                            filter === f.id
                                ? 'bg-[#2a2a2a] text-white border-[#333333]'
                                : 'bg-[#161616] text-slate-400 border-[#2a2a2a] hover:text-white hover:bg-[#222222]'
                        }`}
                    >
                        {f.label} <span className="ml-1 text-slate-500">{count(f.id)}</span>
                    </button>
                ))}
            </div>

            {visible.length === 0 && (
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-xl p-10 text-center text-slate-500">
                    Keine Anfragen in dieser Ansicht.
                </div>
            )}

            <div className="space-y-4">
                {visible.map(r => {
                    const status = r.status || 'neu';
                    const isPest = r.typ === 'schaedlingsbekaempfer';
                    const docs: any[] = r.dokumente || [];
                    const allDocs = isPest && docs.length === 3 && docs.every(d => d.url);
                    const busy = busyId === r.id;

                    return (
                        <div key={r.id} className="bg-[#161616] border border-[#2a2a2a] rounded-xl p-5">
                            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                                {/* Contact */}
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h3 className="text-lg font-black text-white m-0">{r.firma || r.name}</h3>
                                        {status === 'geprueft' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#161616] text-green-400 border border-[#2a2a2a]">
                                                <ShieldCheck size={14} /> Geprüft
                                            </span>
                                        )}
                                        {status === 'abgelehnt' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#222222] text-red-400 border border-[#2a2a2a]">
                                                <XCircle size={14} /> Abgelehnt
                                            </span>
                                        )}
                                        {status === 'neu' && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#222222] text-amber-400 border border-[#2a2a2a]">
                                                <Clock size={14} /> Zu prüfen
                                            </span>
                                        )}
                                        {!isPest && (
                                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#222222] text-slate-300 border border-[#2a2a2a]">
                                                Kooperationsanfrage
                                            </span>
                                        )}
                                    </div>
                                    {r.firma && <div className="text-sm text-slate-300">{r.name}</div>}
                                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                                        <span className="inline-flex items-center gap-1"><Mail size={13} /> {r.email}</span>
                                        <span className="inline-flex items-center gap-1"><Phone size={13} /> {r.telefon}</span>
                                        {r.whatsapp && <span className="inline-flex items-center gap-1 text-green-400"><MessageCircle size={13} /> WA: {r.whatsapp}</span>}
                                        {r.telegram && <span className="inline-flex items-center gap-1 text-blue-400"><Send size={13} /> TG: {r.telegram}</span>}
                                        {r.plz && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {r.plz}</span>}
                                        {r.erstellt_am && <span>{new Date(r.erstellt_am).toLocaleDateString('de-DE')}</span>}
                                    </div>
                                    {r.anmerkung && (
                                        <p className="mt-3 text-sm whitespace-pre-wrap m-0" style={{ color: '#cbd5e1' }}>{r.anmerkung}</p>
                                    )}
                                </div>

                                {/* Documents */}
                                {isPest && (
                                    <div className="lg:w-[320px] shrink-0">
                                        <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Nachweise</div>
                                        {docs.length === 0 ? (
                                            <div className="text-sm text-amber-400">Keine Nachweise hochgeladen.</div>
                                        ) : (
                                            <div className="flex flex-col gap-2">
                                                {docs.map(d => (
                                                    d.url ? (
                                                        <a
                                                            key={d.key}
                                                            href={d.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-slate-300 hover:bg-[#1a1a1a] hover:text-white transition-colors no-underline"
                                                        >
                                                            <span className="inline-flex items-center gap-2"><FileText size={15} className="text-blue-400" /> {d.label}</span>
                                                            <ExternalLink size={14} className="text-slate-500" />
                                                        </a>
                                                    ) : (
                                                        <div key={d.key} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-red-400">
                                                            <XCircle size={15} /> {d.label} fehlt
                                                        </div>
                                                    )
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            {isPest && status !== 'geprueft' && (
                                <div className="mt-5 pt-4 border-t border-[#2a2a2a] flex flex-wrap items-center justify-end gap-2">
                                    {status === 'neu' && (
                                        <button
                                            disabled={busy}
                                            onClick={() => handleReject(r)}
                                            className="px-4 py-2 rounded-lg text-sm font-bold bg-[#111111] text-slate-400 border border-[#2a2a2a] hover:text-red-400 hover:bg-[#1a1111] transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            Ablehnen
                                        </button>
                                    )}
                                    <button
                                        disabled={busy || !allDocs}
                                        onClick={() => handleApprove(r)}
                                        title={allDocs ? '' : 'Es müssen alle drei Nachweise vorliegen.'}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#C8102E] text-white hover:bg-[#a60d26] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed border-none"
                                    >
                                        <CheckCircle size={16} /> Geprüft &amp; freischalten
                                    </button>
                                </div>
                            )}
                            {isPest && status === 'geprueft' && (
                                <div className="mt-5 pt-4 border-t border-[#2a2a2a] flex justify-end">
                                    <button
                                        disabled={busy}
                                        onClick={() => handleReject(r)}
                                        className="px-4 py-2 rounded-lg text-sm font-bold bg-[#111111] text-slate-400 border border-[#2a2a2a] hover:text-red-400 hover:bg-[#1a1111] transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        Freigabe widerrufen
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
