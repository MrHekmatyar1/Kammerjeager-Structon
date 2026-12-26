'use client';

import React, { useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FAQ from '@/components/sections/FAQ';
import { createClient } from '@/lib/supabase/client';
import {
    PARTNER_DOCS_BUCKET, PARTNER_DOC_TYPES, PARTNER_DOC_MAX_BYTES, PARTNER_DOC_MIME_TYPES, PARTNER_DOC_ACCEPT,
} from '@/lib/partnerDocs';


// ─── Types & helpers ──────────────────────────────────────────────────────
type PartnerTyp = '' | 'schaedlingsbekaempfer' | 'kooperation';

interface FormData {
    typ: PartnerTyp; name: string; email: string; telefon: string;
    firma: string; plz: string; whatsapp: string; telegram: string;
    anmerkung: string; datenschutz: boolean;
}
const INITIAL: FormData = { typ: '', name: '', email: '', telefon: '', firma: '', plz: '', whatsapp: '', telegram: '', anmerkung: '', datenschutz: false };

const inp: React.CSSProperties = { width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', fontSize: '14px', color: '#374151', background: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', borderRadius: '0' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' };

// ─── VorteileCarousel ────────────────────────────────────────────────────
const TABS = [
    { id: 'auftraege', label: 'Aufträge', sub: 'Direktvermittlung' },
    { id: 'verdienst', label: 'Verdienst', sub: 'Fair & transparent' },
    { id: 'freiheit',  label: 'Freiheit',  sub: 'Volle Kontrolle' },
];

const VORTEIL_CARDS: Record<string, Array<{ tag: string; title: string; desc: string; visual: React.ReactNode }>> = {
    auftraege: [
        {
            tag: 'Aufträge',
            title: 'Vorqualifizierte Anfragen',
            desc: 'Jede Anfrage kommt mit Befall-Typ, Adresse, Kontaktdaten und Dringlichkeit. Sie wissen sofort, worum es geht — kein Kaltakquise-Stress.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px', color: '#475569' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>Neue Anfrage</span>
                        <span style={{ background: '#fef2f2', color: '#C8102E', fontWeight: 700, padding: '2px 6px', borderRadius: '3px', fontSize: '10px' }}>AKUT</span>
                    </div>
                    <div style={{ marginBottom: '4px' }}>Ratten im Keller · Berlin-Mitte</div>
                    <div style={{ marginBottom: '4px', color: '#94a3b8' }}>Heute gemeldet · 2,3 km entfernt</div>
                    <div style={{ background: '#C8102E', color: '#fff', textAlign: 'center', padding: '6px', borderRadius: '4px', fontWeight: 700, marginTop: '8px' }}>Annehmen</div>
                </div>
            ),
        },
        {
            tag: 'Aufträge',
            title: 'Regionale Zuteilung',
            desc: 'Ausschließlich Aufträge in Ihrem Einsatzgebiet. Sie definieren Ihre Postleitzahlen — keine weiten Anfahrtswege, keine verschwendete Zeit.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Ihr Einsatzgebiet</div>
                    {['10115 Berlin-Mitte', '10178 Alexanderplatz', '10117 Mitte', '10119 Prenzlauer Berg'].map((plz, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px', color: '#475569' }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#C8102E', flexShrink: 0 }} />
                            {plz}
                        </div>
                    ))}
                </div>
            ),
        },
        {
            tag: 'Aufträge',
            title: 'Sofort-Benachrichtigung',
            desc: 'Neue Anfragen in Ihrer Region kommen per E-Mail und SMS — in Echtzeit. Schnell reagieren heißt mehr Aufträge sichern.',
            visual: (
                <div style={{ background: '#0f172a', borderRadius: '8px', padding: '14px', fontSize: '11px', color: '#94a3b8' }}>
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', alignItems: 'center' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#C8102E' }} />
                        <span style={{ color: '#e2e8f0', fontWeight: 700 }}>SMS Benachrichtigung</span>
                    </div>
                    <div style={{ color: '#94a3b8' }}>„Neue Anfrage in 10115 Berlin: Schaben-Befall, Dringlichkeit HOCH. Jetzt annehmen ›"</div>
                    <div style={{ marginTop: '8px', color: '#64748b', fontSize: '10px' }}>gerade eben</div>
                </div>
            ),
        },
    ],
    verdienst: [
        {
            tag: 'Verdienst',
            title: 'Faire Provisionsstruktur',
            desc: 'Nur Provision bei erfolgreich abgeschlossenem Auftrag. Keine Grundgebühr, keine Abonnements, keine Mindestabnahme — 100% ergebnisbasiert.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>Abrechnung September</div>
                    {[
                        { label: 'Aufträge abgeschlossen', val: '12' },
                        { label: 'Ihr Umsatz', val: '€ 4.240' },
                        { label: 'Provision (12%)', val: '−€ 508' },
                        { label: 'Ihr Netto', val: '€ 3.732', bold: true },
                    ].map((r, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', color: r.bold ? '#0f172a' : '#64748b', fontWeight: r.bold ? 700 : 400, borderTop: r.bold ? '1px solid #e2e8f0' : 'none', paddingTop: r.bold ? '6px' : 0 }}>
                            <span>{r.label}</span><span style={{ color: r.bold ? '#C8102E' : undefined }}>{r.val}</span>
                        </div>
                    ))}
                </div>
            ),
        },
        {
            tag: 'Verdienst',
            title: 'Keine Kosten bei Stornierung',
            desc: 'Springt ein Kunde ab, zahlen Sie nichts. Abgerechnet wird ausschließlich für abgeschlossene Aufträge — kein finanzielles Risiko.',
            visual: (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '14px', fontSize: '11px' }}>
                    <div style={{ color: '#166534', fontWeight: 700, marginBottom: '8px' }}>Storniert — keine Kosten</div>
                    <div style={{ color: '#4d7c0f' }}>Auftrag #1042 storniert vom Kunden.<br />Provision: €0,00</div>
                    <div style={{ background: '#16a34a', color: '#fff', textAlign: 'center', padding: '6px', borderRadius: '4px', fontWeight: 700, marginTop: '10px', fontSize: '10px' }}>Kein Abzug von Ihrem Konto</div>
                </div>
            ),
        },
        {
            tag: 'Verdienst',
            title: 'Flexible Preisgestaltung',
            desc: 'Ihre Preise bleiben vollständig in Ihren Händen. Wir geben keine Preise vor — Sie kennen Ihren Markt am besten.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Ihr Angebot</div>
                    <div style={{ color: '#475569', marginBottom: '5px' }}>Inspektion + Erstbehandlung</div>
                    <input readOnly value="€ 249,00" style={{ width: '100%', border: '1px solid #C8102E', padding: '6px', fontSize: '13px', fontWeight: 700, color: '#C8102E', background: '#fff', borderRadius: '3px', boxSizing: 'border-box' }} />
                    <div style={{ color: '#94a3b8', fontSize: '10px', marginTop: '4px' }}>Sie bestimmen den Preis — wir vermitteln.</div>
                </div>
            ),
        },
    ],
    freiheit: [
        {
            tag: 'Freiheit',
            title: 'Volle Kapazitätskontrolle',
            desc: 'Sie wählen, welche Aufträge Sie annehmen. Keine Annahmepflicht, keine Mindestquoten — arbeiten Sie, wann und wie viel Sie wollen.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Verfügbarkeit</div>
                    {['Mo', 'Di', 'Mi', 'Do', 'Fr'].map((d, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
                            <span style={{ color: '#475569' }}>{d}</span>
                            <div style={{ width: '32px', height: '16px', borderRadius: '8px', background: i === 2 ? '#e2e8f0' : '#C8102E', position: 'relative', cursor: 'pointer' }}>
                                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#fff', position: 'absolute', top: '2px', right: i === 2 ? 'auto' : '2px', left: i === 2 ? '2px' : 'auto' }} />
                            </div>
                        </div>
                    ))}
                </div>
            ),
        },
        {
            tag: 'Freiheit',
            title: 'Kein Vertragszwang',
            desc: 'Keine Mindestlaufzeit, kein Abo. Sie melden sich an, nehmen Aufträge an — und können jederzeit pausieren oder aufhören.',
            visual: (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', fontSize: '11px', color: '#475569' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Partnervertrag</div>
                    <div style={{ marginBottom: '4px' }}>Mindestlaufzeit: <strong style={{ color: '#16a34a' }}>Keine</strong></div>
                    <div style={{ marginBottom: '4px' }}>Monatliche Gebühr: <strong style={{ color: '#16a34a' }}>€0</strong></div>
                    <div style={{ marginBottom: '4px' }}>Kündigungsfrist: <strong style={{ color: '#16a34a' }}>Sofort</strong></div>
                    <div style={{ background: '#C8102E', color: '#fff', textAlign: 'center', padding: '6px', borderRadius: '4px', fontWeight: 700, marginTop: '10px' }}>Jetzt kostenlos starten</div>
                </div>
            ),
        },
        {
            tag: 'Freiheit',
            title: 'Innovative Plattform',
            desc: 'Mitgestalten statt nur nutzen — wir entwickeln die Plattform gemeinsam mit unseren Partnern. Ihr Feedback wird direkt umgesetzt.',
            visual: (
                <div style={{ background: '#0f172a', borderRadius: '8px', padding: '14px', fontSize: '11px', color: '#94a3b8' }}>
                    <div style={{ color: '#e2e8f0', fontWeight: 700, marginBottom: '8px' }}>Partner-Feedback</div>
                    {[
                        { text: 'Routenoptimierung', done: true },
                        { text: 'HACCP-Export PDF', done: true },
                        { text: 'Gruppenaufträge', done: false },
                    ].map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                            <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: f.done ? '#C8102E' : '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                {f.done && <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><polyline points="2,5 4,7 8,3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                            </div>
                            <span style={{ color: f.done ? '#e2e8f0' : '#64748b', textDecoration: f.done ? 'none' : 'none' }}>{f.text}</span>
                        </div>
                    ))}
                </div>
            ),
        },
    ],
};

function VorteileCarousel() {
    const [activeTab, setActiveTab] = useState<string>('auftraege');
    const [hoveredCard, setHoveredCard] = useState<number | null>(null);
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const isDragging = React.useRef(false);
    const startX = React.useRef(0);
    const scrollLeft = React.useRef(0);

    // Mouse drag handlers
    const onMouseDown = (e: React.MouseEvent) => {
        if (!scrollRef.current) return;
        isDragging.current = true;
        startX.current = e.pageX - scrollRef.current.offsetLeft;
        scrollLeft.current = scrollRef.current.scrollLeft;
        scrollRef.current.style.cursor = 'grabbing';
        scrollRef.current.style.userSelect = 'none';
    };
    const onMouseMove = (e: React.MouseEvent) => {
        if (!isDragging.current || !scrollRef.current) return;
        e.preventDefault();
        const x = e.pageX - scrollRef.current.offsetLeft;
        const walk = (x - startX.current) * 1.2;
        scrollRef.current.scrollLeft = scrollLeft.current - walk;
    };
    const onMouseUp = () => {
        isDragging.current = false;
        if (scrollRef.current) { scrollRef.current.style.cursor = 'grab'; scrollRef.current.style.userSelect = ''; }
    };

    const cards = VORTEIL_CARDS[activeTab] || [];

    return (
        <section style={{ background: '#fff', borderTop: '1px solid #f1f5f9', paddingTop: '64px', paddingBottom: '80px', overflow: 'hidden' }}>
            {/* Header + tabs */}
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
                <p style={{ fontSize: '12px', fontWeight: 700, color: '#C8102E', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '10px' }}>Ihre Vorteile als Partner</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '0' }}>
                    <h2 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: 'clamp(1.7rem, 3.5vw, 2.6rem)', color: '#0f172a', lineHeight: 1.1, letterSpacing: '-0.02em', margin: 0 }}>
                        Warum mit uns<br />zusammenarbeiten?
                    </h2>
                    <p style={{ fontSize: '15px', color: '#64748b', lineHeight: 1.7, maxWidth: '420px', margin: 0 }}>
                        Wir bringen die Kunden, Sie bringen die Expertise. Entscheiden Sie selbst, wie viel Sie arbeiten.
                    </p>
                </div>

                {/* Tab bar — like Stripe's "Нет кода | Низкий код | API" */}
                <div style={{ display: 'flex', gap: '0', borderBottom: '2px solid #e2e8f0', marginTop: '40px', overflowX: 'auto' }}>
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); if (scrollRef.current) scrollRef.current.scrollLeft = 0; }}
                            style={{
                                padding: '12px 24px 14px',
                                background: 'none',
                                border: 'none',
                                borderBottom: `3px solid ${activeTab === tab.id ? '#C8102E' : 'transparent'}`,
                                marginBottom: '-2px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                flexShrink: 0,
                            }}
                        >
                            <div style={{ fontSize: '14px', fontWeight: 700, color: activeTab === tab.id ? '#C8102E' : '#64748b', transition: 'color 0.15s' }}>{tab.label}</div>
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>{tab.sub}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Drag-scrollable card track */}
            <div
                ref={scrollRef}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                onMouseLeave={onMouseUp}
                style={{
                    display: 'flex',
                    gap: '16px',
                    overflowX: 'auto',
                    scrollSnapType: 'x mandatory',
                    scrollbarWidth: 'none',
                    WebkitOverflowScrolling: 'touch',
                    cursor: 'grab',
                    paddingLeft: 'max(24px, calc((100vw - 1200px) / 2 + 24px))',
                    paddingRight: '40px',
                    paddingTop: '32px',
                    paddingBottom: '8px',
                }}
            >
                {cards.map((card, i) => (
                    <div
                        key={`${activeTab}-${i}`}
                        onMouseEnter={() => setHoveredCard(i)}
                        onMouseLeave={() => setHoveredCard(null)}
                        style={{
                            flexShrink: 0,
                            width: '320px',
                            scrollSnapAlign: 'start',
                            display: 'flex',
                            flexDirection: 'column',
                            background: '#fff',
                            border: `1px solid ${hoveredCard === i ? '#C8102E' : '#e2e8f0'}`,
                            borderTop: `3px solid ${hoveredCard === i ? '#C8102E' : '#cbd5e1'}`,
                            borderRadius: '2px',
                            padding: '28px 24px 24px',
                            transition: 'all 0.18s ease',
                            transform: hoveredCard === i ? 'translateY(-6px)' : 'translateY(0)',
                            boxShadow: hoveredCard === i ? '0 12px 28px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.06)' : '0 1px 4px rgba(0,0,0,0.04)',
                            cursor: isDragging.current ? 'grabbing' : 'pointer',
                            minHeight: '400px',
                        }}
                    >
                        {/* Tag */}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#C8102E', flexShrink: 0 }} />
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#C8102E', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{card.tag}</span>
                        </div>

                        {/* Title + desc */}
                        <h3 style={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700, fontSize: '20px', color: '#0f172a', lineHeight: 1.3, marginBottom: '10px', letterSpacing: '-0.01em' }}>
                            {card.title}
                        </h3>
                        <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.7, marginBottom: '20px' }}>{card.desc}</p>

                        {/* Link */}
                        <a href="#anmelden" style={{ fontSize: '13px', fontWeight: 600, color: '#C8102E', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', marginBottom: '24px' }}>
                            Mehr erfahren <span style={{ transition: 'transform 0.15s', transform: hoveredCard === i ? 'translateX(4px)' : 'translateX(0)', display: 'inline-block' }}>›</span>
                        </a>

                        {/* Visual mockup */}
                        <div style={{ marginTop: 'auto' }}>{card.visual}</div>
                    </div>
                ))}

                {/* Spacer so last card isn't flush to edge */}
                <div style={{ flexShrink: 0, width: '1px' }} />
            </div>
        </section>
    );
}

// ─── Form ────────────────────────────────────────────────────────────────
function PartnerForm() {
    const [form, setForm] = useState<FormData>(INITIAL);
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');
    const [files, setFiles] = useState<Record<string, File | null>>({});

    const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
        setForm(p => ({ ...p, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

    // Uploads the three verification documents straight into the private storage bucket.
    // Returns an error message (string) or the storage folder name.
    const uploadDocs = async (): Promise<string | { folder: string }> => {
        const meta: { key: string; name: string; type: string; size: number }[] = [];
        for (const d of PARTNER_DOC_TYPES) {
            const f = files[d.key];
            if (!f) return `Bitte laden Sie Ihre ${d.label} hoch.`;
            if (!PARTNER_DOC_MIME_TYPES[f.type]) return `${d.label}: Bitte eine PDF-, JPG- oder PNG-Datei verwenden.`;
            if (f.size > PARTNER_DOC_MAX_BYTES) return `${d.label}: Die Datei darf maximal 8 MB groß sein.`;
            meta.push({ key: d.key, name: f.name, type: f.type, size: f.size });
        }
        const r = await fetch('/api/partner-register/upload-urls', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files: meta }),
        });
        const j = await r.json();
        if (!r.ok) return j.error || 'Upload konnte nicht vorbereitet werden.';
        const supabase = createClient();
        for (const u of j.uploads as { key: string; path: string; token: string }[]) {
            const { error: upErr } = await supabase.storage.from(PARTNER_DOCS_BUCKET).uploadToSignedUrl(u.path, u.token, files[u.key] as File);
            if (upErr) return 'Der Upload ist fehlgeschlagen. Bitte versuchen Sie es erneut.';
        }
        return { folder: j.folder as string };
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!form.datenschutz) { setError('Bitte stimmen Sie der Datenschutzerklärung zu.'); return; }
        setLoading(true);
        try {
            let dokumente_ordner: string | undefined;
            if (form.typ === 'schaedlingsbekaempfer') {
                const up = await uploadDocs();
                if (typeof up === 'string') { setError(up); return; }
                dokumente_ordner = up.folder;
            }
            const res = await fetch('/api/partner-register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, dokumente_ordner }) });
            const data = await res.json();
            if (!res.ok) setError(data.error || 'Fehler beim Senden.');
            else setSent(true);
        } catch { setError('Netzwerkfehler. Bitte versuchen Sie es erneut.'); }
        finally { setLoading(false); }
    };

    if (sent) {
        const isPest = form.typ === 'schaedlingsbekaempfer';
        const nextSteps = [
            { n: '01', title: 'Prüfung', desc: 'Wir prüfen Ihre Gewerbeanmeldung, den Sachkundenachweis und die Haftpflichtversicherung und melden uns innerhalb von 24 Stunden bei Ihnen.' },
            { n: '02', title: 'Freischaltung', desc: 'Nach erfolgreicher Prüfung schalten wir Ihr Partner-Konto frei.' },
            { n: '03', title: 'Anmelden', desc: `Melden Sie sich im Partnerbereich mit der E-Mail-Adresse ${form.email} an und erhalten Sie Ihre ersten Aufträge.` },
        ];
        return (
            <div style={{ textAlign: 'center' }}>
                <div style={{ width: '56px', height: '56px', background: '#C8102E', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
                <h3 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: '32px', fontWeight: 900, textTransform: 'uppercase', color: '#1E293B', marginBottom: '10px' }}>Vielen Dank!</h3>
                <p style={{ color: '#64748b', fontSize: '15px', maxWidth: '440px', margin: '0 auto', lineHeight: 1.7 }}>
                    {isPest
                        ? 'Wir haben Ihre Anfrage und Ihre Nachweise erhalten.'
                        : 'Wir haben Ihre Anfrage erhalten und melden uns innerhalb von 24 Stunden bei Ihnen.'}
                </p>
                {isPest && (
                    <div style={{ textAlign: 'left', marginTop: '32px', borderTop: '1px solid #f1f5f9', paddingTop: '28px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                        <p style={{ fontSize: '12px', fontWeight: 700, color: '#C8102E', letterSpacing: '0.2em', textTransform: 'uppercase', margin: 0 }}>So geht es weiter</p>
                        {nextSteps.map(s => (
                            <div key={s.n} style={{ display: 'flex', gap: '18px', alignItems: 'flex-start' }}>
                                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '32px', lineHeight: 1, color: '#C8102E', minWidth: '40px' }}>{s.n}</span>
                                <div>
                                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#1E293B', marginBottom: '4px' }}>{s.title}</div>
                                    <div style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.65, wordBreak: 'break-word' }}>{s.desc}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <>
                                <h2 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: 'clamp(1.8rem, 3vw, 2.6rem)', textTransform: 'uppercase', color: '#1E293B', marginBottom: '10px' }}>Jetzt anmelden</h2>
                                <p style={{ fontSize: '15px', color: '#64748b', lineHeight: 1.7, marginBottom: '32px' }}>
                                    Sie haben Interesse an einer Kooperation?<br />Melden Sie sich und wir treten mit Ihnen in Kontakt.
                                </p>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
                <label style={lbl}>Sind Sie Schädlingsbekämpfer? <span style={{ color: '#C8102E' }}>*</span></label>
                <select value={form.typ} onChange={set('typ')} required style={{ ...inp, cursor: 'pointer' }}>
                    <option value="" disabled>Bitte auswählen</option>
                    <option value="schaedlingsbekaempfer">Ja, ich bin Schädlingsbekämpfer.</option>
                    <option value="kooperation">Nein, aber ich interessiere mich für eine Zusammenarbeit.</option>
                </select>
            </div>

            {form.typ && (<>
                <hr style={{ border: 'none', borderTop: '1px solid #f1f5f9', margin: '6px 0' }} />
                <h4 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '20px', textTransform: 'uppercase', color: '#1E293B', margin: 0 }}>Ansprechpartner</h4>

                <div>
                    <label style={lbl}>Name <span style={{ color: '#C8102E' }}>*</span></label>
                    <input value={form.name} onChange={set('name')} required style={inp} placeholder="Max Mustermann" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                        <label style={lbl}>E-Mail <span style={{ color: '#C8102E' }}>*</span></label>
                        <input type="email" value={form.email} onChange={set('email')} required style={inp} placeholder="info@firma.de" />
                    </div>
                    <div>
                        <label style={lbl}>Telefon <span style={{ color: '#C8102E' }}>*</span></label>
                        <input type="tel" value={form.telefon} onChange={set('telefon')} required style={inp} placeholder="+49 30 …" />
                    </div>
                </div>

                {form.typ === 'schaedlingsbekaempfer' && (
                    <>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={lbl}>Firma / Unternehmensname</label>
                                <input value={form.firma} onChange={set('firma')} style={inp} placeholder="Muster GmbH" />
                            </div>
                            <div>
                                <label style={lbl}>Einsatzgebiet / PLZ</label>
                                <input value={form.plz} onChange={set('plz')} style={inp} placeholder="10115, 12205 …" />
                            </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={lbl}>WhatsApp-Nummer (optional)</label>
                                <input type="tel" value={form.whatsapp} onChange={set('whatsapp')} style={inp} placeholder="+49 170 …" />
                            </div>
                            <div>
                                <label style={lbl}>Telegram Chat-ID (optional)</label>
                                <input value={form.telegram} onChange={set('telegram')} style={inp} placeholder="z.B. 123456789" />
                            </div>
                        </div>
                    </>
                )}

                <div>
                    <label style={lbl}>Anmerkungen (optional)</label>
                    <textarea value={form.anmerkung} onChange={set('anmerkung')} rows={3} style={{ ...inp, resize: 'vertical' }} placeholder="Erfahrungen, Kapazitäten, Fragen ..." />
                </div>

                {form.typ === 'schaedlingsbekaempfer' && (
                    <>
                        <hr style={{ border: 'none', borderTop: '1px solid #f1f5f9', margin: '6px 0' }} />
                        <h4 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '20px', textTransform: 'uppercase', color: '#1E293B', margin: 0 }}>Nachweise</h4>
                        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                            Zur Prüfung vor Ihrer Freischaltung. PDF, JPG oder PNG, max. 8 MB pro Datei. Ihre Unterlagen werden vertraulich behandelt und ausschließlich zur Prüfung verwendet.
                        </p>
                        {PARTNER_DOC_TYPES.map(d => (
                            <div key={d.key}>
                                <label style={lbl}>{d.label} <span style={{ color: '#C8102E' }}>*</span></label>
                                {/* Custom file picker so the texts are always German (native input follows browser language) */}
                                <input
                                    id={`doc-${d.key}`}
                                    type="file"
                                    accept={PARTNER_DOC_ACCEPT}
                                    onChange={e => setFiles(p => ({ ...p, [d.key]: e.target.files?.[0] || null }))}
                                    className="sr-only"
                                />
                                <label
                                    htmlFor={`doc-${d.key}`}
                                    style={{ ...inp, padding: '9px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: 0 }}
                                >
                                    <span style={{ background: '#1E293B', color: '#fff', padding: '3px 8px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                                        Datei wählen
                                    </span>
                                    <span style={{ fontSize: '14px', color: files[d.key] ? '#374151' : '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {files[d.key]?.name || 'Keine Datei ausgewählt'}
                                    </span>
                                </label>
                            </div>
                        ))}
                    </>
                )}

                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px', background: '#f8fafc', border: '1px solid #d1d5db' }}>
                    <input type="checkbox" id="ds" checked={form.datenschutz} onChange={set('datenschutz')} style={{ marginTop: '2px', accentColor: '#C8102E', flexShrink: 0, width: '15px', height: '15px', cursor: 'pointer' }} />
                    <label htmlFor="ds" style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6, cursor: 'pointer' }}>
                        Ich stimme zu, dass meine Daten zur Kontaktaufnahme und Partnerschaftsvermittlung sowie meine hochgeladenen Nachweise zur Prüfung meiner Berechtigung verarbeitet werden (Art. 6 Abs. 1 lit. b DSGVO). Ich habe die <a href="/datenschutz" target="_blank" style={{ color: '#C8102E', textDecoration: 'underline' }}>Datenschutzerklärung</a> gelesen.{' '}<span style={{ color: '#C8102E' }}>*</span>
                    </label>
                </div>
            </>)}

            {error && <div style={{ padding: '11px 14px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '14px' }}>{error}</div>}

            {form.typ && (
                <button type="submit" disabled={loading} className="btn-color-hover" style={{ backgroundColor: loading ? '#94a3b8' : '#C8102E', color: '#fff', padding: '13px', fontWeight: 700, fontSize: '14px', letterSpacing: '0.08em', textTransform: 'uppercase', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', width: '100%' }}>
                    {loading ? 'Wird gesendet …' : 'Jetzt Partner werden'}
                </button>
            )}
        </form>
        </>
    );
}

// ─── Page ────────────────────────────────────────────────────────────────
export default function PartnerPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <Header />
            <main style={{ paddingTop: '68px' }} className="flex-grow w-full">


                {/* 1 ─ HERO SECTION */}
                <section style={{ padding: '40px 0 0', background: '#ffffff', overflow: 'hidden', position: 'relative', minHeight: '800px' }}>
                    <div style={{
                        maxWidth: '1200px', margin: '0 auto', padding: '0 24px',
                        display: 'grid', gridTemplateColumns: '1fr 1fr',
                        gap: '40px', alignItems: 'center', minHeight: '760px',
                        position: 'relative', zIndex: 1,
                    }} className="partner-hero-grid">

                        {/* LEFT: headline + body + buttons + partnership card */}
                        <div style={{ paddingBottom: '80px' }}>
                            <h1 style={{
                                fontFamily: 'Inter, system-ui, sans-serif',
                                fontWeight: 800,
                                fontSize: 'clamp(2.4rem, 4.2vw, 3.8rem)',
                                lineHeight: 1.07,
                                color: '#0f172a',
                                marginBottom: '22px',
                                letterSpacing: '-0.03em',
                            }}>
                                Starten.<br />
                                <span style={{ color: '#C8102E' }}>Wachsen.</span><br />
                                Verdienen.
                            </h1>
                            <p style={{ fontSize: '17px', color: '#475569', lineHeight: 1.75, maxWidth: '440px', marginBottom: '34px' }}>
                                Qualifizierte Kunden-Anfragen direkt in Ihrer Region — ohne Kaltakquise, ohne Monatsgebühr. Melden Sie sich an und erhalten Sie Ihren ersten Auftrag innerhalb weniger Tage.
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', marginBottom: '48px' }}>
                                <a href="#anmelden" style={{
                                    backgroundColor: '#C8102E', color: '#fff',
                                    padding: '12px 28px', fontWeight: 700, fontSize: '15px',
                                    letterSpacing: '0.03em', textDecoration: 'none',
                                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                                    boxShadow: '0 4px 18px rgba(200,16,46,0.28)',
                                    borderRadius: '6px',
                                }}>
                                    Jetzt anmelden <span style={{ fontSize: '17px' }}>›</span>
                                </a>
                                <a href="#vorteile" style={{
                                    fontSize: '15px', fontWeight: 600, color: '#475569',
                                    textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px',
                                }}>
                                    Alle Vorteile <span>›</span>
                                </a>
                            </div>

                            {/* Partnership callout card */}
                            <div style={{ position: 'relative', display: 'inline-block', maxWidth: '360px', width: '100%' }}>
                                <div style={{
                                    height: '4px',
                                    background: 'linear-gradient(90deg, #C8102E 0%, #e84c1e 30%, #f97316 55%, #C8102E 78%, #6b0014 100%)',
                                    borderRadius: '6px 6px 0 0',
                                }} />
                                <div style={{
                                    background: '#fff',
                                    border: '1px solid #e2e8f0',
                                    borderTop: 'none',
                                    padding: '20px 24px',
                                    boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
                                    borderRadius: '0 0 6px 6px',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '12px' }}>
                                        <div style={{ width: '20px', height: '20px', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '3px', flexShrink: 0 }}>
                                            <span style={{ color: '#fff', fontWeight: 900, fontSize: '12px', lineHeight: 1 }}>K</span>
                                        </div>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Kammerjäger Structon</span>
                                    </div>
                                    <p style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '7px', lineHeight: 1.4 }}>
                                        Partner werden — in 3 Minuten
                                    </p>
                                    <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.65, marginBottom: '14px' }}>
                                        Erstellt für selbstständige Kammerjäger und Schädlingsbekämpfer, die mehr Aufträge ohne Mehraufwand wollen.
                                    </p>
                                    <a href="#anmelden" style={{ fontSize: '13px', fontWeight: 600, color: '#C8102E', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                        Jetzt starten <span style={{ fontSize: '14px' }}>↓</span>
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT: floating dashboard mock cards */}
                        <div className="partner-hero-mock" style={{ position: 'relative', height: '680px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ 
                                position: 'relative', 
                                width: '980px', 
                                height: '600px',
                                transform: 'scale(0.65)',
                                transformOrigin: 'center center',
                            }}>
                                {/* Isolated soft blob behind cards */}
                                <div style={{
                                    position: 'absolute',
                                    top: '50%', left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    width: '800px', height: '800px',
                                    background: 'linear-gradient(135deg, #C8102E 0%, #a78bfa 100%)',
                                    filter: 'blur(120px)',
                                    opacity: 0.12,
                                    borderRadius: '50%',
                                    zIndex: 0,
                                }} />

                                {/* Card 1: Main earnings card (Left) */}
                                <div style={{ position: 'absolute', left: '0px', top: '0px', width: '320px', zIndex: 3 }}>
                                    {/* Top raised part */}
                                    <div style={{
                                        background: '#fff', borderRadius: '16px',
                                        padding: '32px 24px 24px', textAlign: 'center',
                                        boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)',
                                        position: 'relative', zIndex: 2
                                    }}>
                                        <p style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', marginBottom: '8px', letterSpacing: '-0.02em' }}>€280.81</p>
                                        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '24px' }}>Verfügbares Guthaben: €341.42</p>
                                        <div style={{ background: '#111827', color: '#fff', padding: '14px 0', textAlign: 'center', borderRadius: '10px', fontSize: '15px', fontWeight: 600 }}>
                                            Sofort auszahlen
                                        </div>
                                    </div>
                                    
                                    {/* Bottom flat part */}
                                    <div style={{
                                        background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(12px)',
                                        borderRadius: '0 0 16px 16px',
                                        marginTop: '-16px', paddingTop: '32px',
                                        border: '1px solid rgba(255,255,255,0.6)',
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.05)'
                                    }}>
                                        <div style={{ padding: '0 24px 12px' }}>
                                            <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>Letzte Aufträge</p>
                                        </div>
                                        <div>
                                            {[
                                                { amount: '€432.33', info: '19 Aufträge', date: 'Erhalten am 17.09.2026' },
                                                { amount: '€487.32', info: '21 Aufträge', date: 'Erhalten am 16.09.2026' },
                                                { amount: '€290.79', info: '17 Aufträge', date: 'Erhalten am 15.09.2026' },
                                            ].map((r, i) => (
                                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 24px', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                                                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><polyline points="3,7 6,10 11,4" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                                    </div>
                                                    <div>
                                                        <p style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', margin: '0 0 2px' }}>{r.amount} <span style={{ fontWeight: 400, color: '#64748b', fontSize: '13px' }}>({r.info})</span></p>
                                                        <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>{r.date}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{ height: '16px' }} />
                                    </div>
                                </div>

                                {/* Card 2: Revenue / analytics card (Right) */}
                                <div style={{
                                    position: 'absolute', right: '0px', top: '0px',
                                    width: '420px', background: '#fff', borderRadius: '16px',
                                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', 
                                    zIndex: 2, padding: '24px'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                                        <div>
                                            <p style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, marginBottom: '8px' }}>Einnahmen</p>
                                            <p style={{ fontSize: '28px', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', margin: 0 }}>€5.839,41</p>
                                        </div>
                                        <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6' }} />
                                                <span style={{ fontSize: '11px', color: '#64748b' }}>Offen</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#fb7185' }} />
                                                <span style={{ fontSize: '11px', color: '#64748b' }}>Erhalten</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bar chart - 12 bars */}
                                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '100px', marginBottom: '12px', padding: '0 8px' }}>
                                        {[15, 20, 25, 30, 35, 45, 40, 50, 65, 75, 80, 90].map((h, i) => (
                                            <div key={i} style={{
                                                flex: 1, borderRadius: '3px 3px 0 0',
                                                background: i === 11 ? '#a78bfa' : `rgba(251, 113, 133, ${0.4 + i * 0.05})`,
                                                height: `${h}%`,
                                            }} />
                                        ))}
                                    </div>
                                    
                                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '20px', marginBottom: '20px' }}>
                                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>Sep 2025</span>
                                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>Sep 2026</span>
                                    </div>
                                    
                                    {/* Inner box for summary */}
                                    <div style={{ background: '#fafafa', borderRadius: '12px', border: '1px solid #f1f5f9', padding: '20px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                            <p style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: 0 }}>September Übersicht</p>
                                            <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px', background: '#fff' }}>
                                                Sep 2026
                                                <svg width="10" height="10" viewBox="0 0 14 14" fill="none"><path d="M4 6L7 9L10 6" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                            </div>
                                        </div>
                                        
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                            {[
                                                { label: 'Umsatz aus Aufträgen', val: '€1.216,75' },
                                                { label: 'Unbearbeitete Anfragen', val: '€4.244,87' },
                                                { label: 'Abzüglich Stornos', val: '€22,38' },
                                                { label: 'Abzüglich Reklamationen', val: '€8,74' },
                                                { label: 'Abzüglich Gebühren', val: '€190,56' },
                                            ].map((row, i) => (
                                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '12px', color: '#0f172a', fontWeight: 600 }}>{row.label}</span>
                                                    <span style={{ fontSize: '12px', color: '#64748b' }}>{row.val}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Card 3: First payment badge (Floating center) */}
                                <div style={{
                                    position: 'absolute', top: '400px', left: '300px',
                                    background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)',
                                    borderRadius: '16px',
                                    padding: '28px 36px', 
                                    boxShadow: '0 30px 60px -15px rgba(0,0,0,0.15)',
                                    zIndex: 5, width: '240px', textAlign: 'center',
                                }}>
                                    <div style={{
                                        width: '40px', height: '40px', borderRadius: '50%', background: '#6366f1',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        margin: '0 auto 16px',
                                        boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
                                    }}>
                                        <svg width="18" height="18" viewBox="0 0 14 14" fill="none"><polyline points="3,7 6,10 11,4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                    </div>
                                    <p style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.02em' }}>€120.56</p>
                                    <p style={{ fontSize: '15px', color: '#64748b', margin: 0 }}>Erster Auftrag erhalten!</p>
                                </div>

                                {/* Card 4: Payment link card (Floating bottom left) */}
                                <div style={{
                                    position: 'absolute', top: '400px', left: '0px',
                                    background: '#fff', borderRadius: '16px',
                                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                                    zIndex: 4, width: '280px', overflow: 'hidden'
                                }}>
                                    <div style={{ padding: '24px' }}>
                                        <p style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>
                                            Zahlungslink ist <span style={{ color: '#6366f1' }}>aktiv</span>
                                        </p>
                                        <p style={{ fontSize: '13px', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
                                            Teilen Sie Ihren Zahlungslink, um Zahlungen von Kunden zu erhalten.
                                        </p>
                                    </div>
                                    <div style={{ background: '#f3e8ff', padding: '16px 24px', borderTop: '1px solid #e9d5ff' }}>
                                        <p style={{ fontSize: '14px', fontWeight: 600, color: '#6366f1', margin: 0 }}>
                                            structon.de/pay/aEU...
                                        </p>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>

                    <style>{`
                        @media(max-width:768px){
                            .partner-hero-grid{ grid-template-columns:1fr !important; }
                            .partner-hero-mock{ display:none !important; }
                        }
                    `}</style>
                </section>


                {/* 2 ─ VORTEILE — Stripe-style tabbed drag-carousel */}
                <VorteileCarousel />

                {/* 4 ─ SO FUNKTIONIERT'S */}
                <section style={{ padding: '80px 0', background: '#fff', borderTop: '1px solid #f1f5f9' }}>
                    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
                        <p style={{ fontSize: '12px', fontWeight: 700, color: '#C8102E', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '12px' }}>Der Prozess</p>
                        <h2 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', textTransform: 'uppercase', color: '#1E293B', marginBottom: '48px' }}>So funktioniert&apos;s</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                            {[
                                { n: '1', title: 'Kunde meldet ein Problem', desc: 'Schädlingsbefall wird online oder telefonisch an unser Service-Team übermittelt.' },
                                { n: '2', title: 'Wir qualifizieren den Auftrag', desc: 'Unser Team prüft die Anfrage und klärt alle Details vorab mit dem Kunden (Lead-Gating).' },
                                { n: '3', title: 'Benachrichtigung über neue Aufträge', desc: 'Sie erhalten passende Aufträge direkt per E-Mail oder SMS mit allen relevanten Details.' },
                                { n: '4', title: 'Auftrag annehmen oder ablehnen', desc: 'Sie entscheiden völlig flexibel und unverbindlich, ob Sie den jeweiligen Auftrag übernehmen möchten.' },
                                { n: '5', title: 'Ausführung des Auftrags', desc: 'Sie vereinbaren den Termin, führen die Schädlingsbekämpfung durch und dokumentieren den Abschluss.' },
                                { n: '6', title: 'Erfolgreiche Abrechnung', desc: 'Erst nach erfolgreichem Abschluss wird eine transparente Vermittlungsprovision berechnet. Keine versteckten Kosten.' },
                            ].map((item, i) => (
                                <div key={item.n} style={{ display: 'flex', gap: '24px', padding: '28px 0', borderBottom: i < 5 ? '1px solid #f1f5f9' : 'none', alignItems: 'flex-start' }}>
                                    <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '28px', color: '#94a3b8', lineHeight: 1.2, flexShrink: 0, width: '28px', paddingTop: '1px' }}>{item.n}</span>
                                    <div>
                                        <h4 style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '18px', color: '#1E293B', textTransform: 'uppercase', marginBottom: '6px' }}>{item.title}</h4>
                                        <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.75, margin: 0 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 5 ─ REGISTRATION FORM (bottom) */}
                <section id="anmelden" style={{ padding: '80px 0', background: '#e8edf2', borderTop: '1px solid #e5e7eb' }}>
                    <div style={{ maxWidth: '760px', margin: '0 auto', padding: '0 24px' }}>
                        <div style={{ background: '#fff', border: '1px solid #d1d5db', boxShadow: '0 4px 24px rgba(0,0,0,0.05)', padding: '48px 40px' }}>
                            <PartnerForm />
                        </div>
                    </div>
                </section>



                {/* ── FAQ ── */}
                <div className="w-full px-4 mb-20 md:mb-28">
                    <FAQ 
                        title="Häufige Fragen für Partner" 
                        faqs={[
                            { question: "Gibt es wirklich keine monatlichen Grundgebühren?", answer: "Ja, unser Modell ist 100% fair. Es gibt keine Abo-Kosten, keine Einrichtungsgebühr und keine versteckten Kosten. Sie zahlen nur eine Provision, wenn Sie einen Auftrag erfolgreich abgeschlossen haben." },
                            { question: "Wie erhalte ich Aufträge in meiner Region?", answer: "Sie definieren in Ihrem Profil genau Ihren Einsatzradius (z.B. 30 km um Ihren Standort) und welche Leistungen Sie anbieten. Sie erhalten per E-Mail oder SMS sofort eine Benachrichtigung, wenn ein passender Auftrag in Ihrer Nähe verfügbar ist." },
                            { question: "Muss ich jeden Auftrag annehmen?", answer: "Nein, Sie sind völlig frei in Ihrer Entscheidung. Wenn Sie keine Kapazitäten haben, ignorieren Sie die Anfrage einfach. Es gibt keine Annahmequote, die Sie erfüllen müssen." },
                            { question: "Wie läuft die Bezahlung mit dem Kunden ab?", answer: "Sie rechnen direkt mit dem Kunden vor Ort ab – ganz so, wie Sie es gewohnt sind (Bar, EC-Karte, Rechnung). Anschließend erhalten wir unsere Vermittlungsprovision von Ihnen." }
                        ]} 
                    />
                </div>

            </main>
            <div style={{ marginTop: '-64px' }}>
                <Footer />
            </div>
        </div>
    );
}
