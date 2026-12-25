import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import ChatBot from '@/components/interactive/ChatBot';
import PageActionButtons from '@/components/interactive/PageActionButtons';
import { SITE } from '@/lib/site.config';

export const metadata: Metadata = {
    title: 'Häufige Fragen (FAQ) zur Schädlingsbekämpfung | Kammerjäger Structon',
    description:
        'Antworten auf alle wichtigen Fragen zu Einsatzzeiten, Kosten, Haustiersicherheit, Diskretion, Ablauf der Behandlung und gewerblicher Schädlingsbekämpfung.',
    alternates: {
        canonical: `${SITE.url}/faq`,
    },
};

type FAQSection = {
    id: string;
    label: string;
    title: string;
    relatedHref?: string;
    relatedLabel?: string;
    items: { q: string; a: string }[];
};

const FAQ_SECTIONS: FAQSection[] = [
    {
        id: 'einsatz',
        label: 'Einsatzzeit',
        title: 'Ablauf & Einsatzzeit',
        relatedHref: '/notdienst',
        relatedLabel: 'Zur Notdienst-Übersicht',
        items: [
            {
                q: 'Wie schnell kann ein Kammerjäger vor Ort sein?',
                a: 'In akuten Fällen ist in der Regel ein Termin innerhalb von 24 Stunden möglich. Bei starkem Befall und freier Kapazität im Umkreis reagieren viele Partner oft noch am selben Tag.',
            },
            {
                q: 'Wie läuft eine Buchung über Kammerjäger Structon ab?',
                a: 'Sie schildern Ihr Problem kurz online (Schädling, Postleitzahl, Befallsstärke). Ihre Anfrage wird direkt an aktive Fachbetriebe in Ihrem Umkreis weitergeleitet. Der zuständige Betrieb meldet sich telefonisch bei Ihnen und stimmt Termin sowie Vorgehen ab.',
            },
            {
                q: 'Muss ich vor dem Termin etwas vorbereiten?',
                a: 'In der Regel genügt es, den Zugang zu den betroffenen Bereichen freizuhalten und offene Lebensmittel wegzuräumen. Falls besondere Vorbereitungen nötig sind – etwa bei Bettwanzen – erklärt der Fachbetrieb Ihnen das vorab genau.',
            },
        ],
    },
    {
        id: 'preise',
        label: 'Preise',
        title: 'Preise & Bezahlung',
        relatedHref: '/preise',
        relatedLabel: 'Alle Details zu Kosten & Richtwerten',
        items: [
            {
                q: 'Was kostet ein Kammerjäger-Einsatz?',
                a: 'Die Kosten hängen von Schädlingsart, Befallsstärke, Fläche und Zugänglichkeit ab. Nach der Ersteinschätzung erhalten Sie vom Fachbetrieb vor Beginn der Arbeiten eine klare Preisauskunft bzw. ein Festpreis-Angebot.',
            },
            {
                q: 'Ist die Anfrage über Ihre Website wirklich kostenlos?',
                a: 'Ja. Für Kundinnen und Kunden fallen weder Vermittlungsgebühren noch Vorabkosten an. Kosten entstehen erst, wenn Sie dem Angebot des Fachbetriebs zustimmen.',
            },
            {
                q: 'Wer zahlt den Kammerjäger – Mieter oder Vermieter?',
                a: 'Wenn der Befall nicht vom Mieter verursacht wurde (zum Beispiel durch bauliche Mängel, undichte Leitungen oder Ratten im Gemeinschaftskeller), trägt in der Regel der Vermieter die Kosten. Informieren Sie Ihren Vermieter idealerweise vorab.',
            },
            {
                q: 'Bekomme ich eine Rechnung für Hausverwaltung oder Versicherung?',
                a: 'Ja. Nach Abschluss erhalten Sie vom ausführenden Fachbetrieb eine ordentliche Rechnung sowie auf Wunsch eine Dokumentation der Maßnahmen.',
            },
        ],
    },
    {
        id: 'sicherheit',
        label: 'Sicherheit & Haustiere',
        title: 'Sicherheit, Kinder & Haustiere',
        items: [
            {
                q: 'Sind die eingesetzten Mittel gefährlich für Haustiere oder Kinder?',
                a: 'Fachbetriebe setzen gezielt zugelassene Präparate und geschlossene Köderstationen ein, damit Kinder und Haustiere nicht damit in Kontakt kommen. Wo möglich werden giftfreie oder besonders schonende Verfahren gewählt.',
            },
            {
                q: 'Worauf muss ich mit Hund, Katze oder Aquarium achten?',
                a: 'Teilen Sie dem Techniker vor Beginn mit, welche Haustiere im Haushalt leben. Fressnäpfe, Spielzeug und Vogelkäfige werden bei Sprühbehandlungen weggeräumt, Aquarien abgedeckt und Belüftungspumpen kurz abgeschaltet. Wann Tiere wieder in den Raum dürfen, sagt Ihnen der Fachmann genau vor Ort.',
            },
            {
                q: 'Werden nur zugelassene Mittel verwendet?',
                a: 'Ja. Professionelle Schädlingsbekämpfer arbeiten ausschließlich mit für den jeweiligen Einsatzzweck zugelassenen Bioziden und mechanischen Verfahren.',
            },
        ],
    },
    {
        id: 'diskretion',
        label: 'Diskretion',
        title: 'Diskretion vor Ort',
        items: [
            {
                q: 'Wie diskret arbeiten die Techniker?',
                a: 'Diskretion gehört zum Standard. Viele Partner fahren mit neutralen oder unauffälligen Fahrzeugen ohne große Schädlings-Aufdrucke und verhalten sich vor Ort ruhig und sachlich.',
            },
            {
                q: 'Werden meine Daten vertraulich behandelt?',
                a: 'Ihre Angaben werden ausschließlich zur Bearbeitung Ihrer Anfrage und zur Weiterleitung an passende Fachbetriebe genutzt. Einzelheiten finden Sie in unserer Datenschutzerklärung.',
            },
        ],
    },
    {
        id: 'behandlung',
        label: 'Behandlung',
        title: 'Behandlung, Verlassen der Wohnung & Nachkontrolle',
        items: [
            {
                q: 'Muss ich während der Behandlung das Haus verlassen?',
                a: 'Bei Köderboxen, Gelverfahren oder dem Entfernen eines einzelnen Wespennests können Sie meistens normal in der Wohnung bleiben. Nur bei bestimmten Sprüh- oder Vernebelungsverfahren müssen die behandelten Räume für einige Stunden geräumt und anschließend gründlich gelüftet werden.',
            },
            {
                q: 'Reicht ein einzelner Termin aus?',
                a: 'Bei Wespen oder leichtem Ameisenbefall oft ja. Bei Bettwanzen, Schaben oder Ratten sind häufig Nachkontrollen oder eine zweite Behandlung sinnvoll, um auch später schlüpfende Stadien sicher zu erfassen.',
            },
            {
                q: 'Was passiert, wenn der Schädling erneut auftritt?',
                a: 'Viele Fachbetriebe regeln Nachkontrollen oder Nachbehandlungen direkt im Angebot. Fragen Sie den Partner vor Beginn gezielt nach den vereinbarten Konditionen für eine eventuelle Nachbehandlung.',
            },
        ],
    },
    {
        id: 'qualifikation',
        label: 'Qualifikation & Gewerbe',
        title: 'Qualifikation der Partner & Gewerbekunden',
        relatedHref: '/geschaeftskunden',
        relatedLabel: 'Infos für Geschäftskunden',
        items: [
            {
                q: 'Welche Qualifikationen haben die vermittelten Fachbetriebe?',
                a: 'Für eine Partnerschaft prüfen wir zentrale Nachweise wie Gewerbeanmeldung, Sachkundenachweis und Betriebshaftpflichtversicherung. Nur freigeschaltete Fachbetriebe erhalten Zugriff auf neue Aufträge.',
            },
            {
                q: 'Bieten Sie auch regelmäßige Kontrollen für Unternehmen an?',
                a: 'Ja. Für Gastronomie, Hotellerie, Lagerbetriebe und öffentliche Einrichtungen vermitteln wir Monitoring- und Präventionskonzepte inklusive HACCP-gerechter Dokumentation.',
            },
            {
                q: 'Kann ich eine Anfrage wieder stornieren?',
                a: 'Solange Sie keinen verbindlichen Einsatztermin mit dem Fachbetrieb vereinbart haben, entstehen Ihnen keine Kosten. Sagen Sie bei geänderten Plänen bitte rechtzeitig telefonisch Bescheid.',
            },
        ],
    },
];

export default function FaqPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col w-full overflow-x-hidden">
            {/* 1. Header */}
            <section className="w-full bg-white border-b border-[#e5e7eb] px-6 pt-12 pb-14 md:pt-20 md:pb-16">
                <div className="max-w-[1100px] mx-auto">
                    <nav aria-label="Breadcrumb" className="text-[13px] text-[#64748b] mb-8 flex items-center gap-2">
                        <Link href="/" className="text-[#64748b] hover:text-[#C8102E] no-underline transition-colors">
                            Startseite
                        </Link>
                        <span>/</span>
                        <span className="text-[#1E293B] font-medium">Häufige Fragen</span>
                    </nav>

                    <div
                        style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            color: '#C8102E',
                            marginBottom: '14px',
                        }}
                    >
                        Häufige Fragen (FAQ)
                    </div>

                    <h1
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(2.4rem, 5.5vw, 4.2rem)',
                            lineHeight: 0.98,
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            letterSpacing: '-0.02em',
                            marginBottom: '20px',
                            maxWidth: '820px',
                        }}
                    >
                        Alle Antworten auf einen Blick.
                    </h1>

                    <p
                        style={{
                            fontSize: '17px',
                            lineHeight: 1.7,
                            color: '#475569',
                            maxWidth: '640px',
                            marginBottom: '28px',
                        }}
                    >
                        Hier finden Sie klare Antworten rund um Einsatzzeiten, Kosten, Sicherheit für Haustiere,
                        Diskretion und den genauen Ablauf einer Schädlingsbekämpfung.
                    </p>

                    {/* Quick section anchors */}
                    <div className="flex flex-wrap gap-2">
                        {FAQ_SECTIONS.map((sec) => (
                            <a
                                key={sec.id}
                                href={`#${sec.id}`}
                                className="px-4 py-2 border border-[#d1d5db] bg-white text-[13px] font-semibold text-[#1E293B] hover:border-[#C8102E] hover:text-[#C8102E] no-underline transition-colors"
                            >
                                {sec.label}
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            {/* 2. Categorized Q&A Sections */}
            <div className="w-full">
                {FAQ_SECTIONS.map((section, secIdx) => (
                    <section
                        key={section.id}
                        id={section.id}
                        className="w-full px-6 py-14 md:py-20 border-b border-[#e5e7eb] scroll-mt-24"
                        style={{ background: secIdx % 2 === 1 ? '#f8fafc' : '#ffffff' }}
                    >
                        <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                            <div className="lg:col-span-4">
                                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '10px' }}>
                                    0{secIdx + 1} · {section.label}
                                </div>
                                <h2
                                    style={{
                                        fontFamily: "'Barlow Condensed', sans-serif",
                                        fontWeight: 900,
                                        fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                                        color: '#1E293B',
                                        textTransform: 'uppercase',
                                        lineHeight: 1.08,
                                        marginBottom: '14px',
                                    }}
                                >
                                    {section.title}
                                </h2>
                                {section.relatedHref && (
                                    <Link
                                        href={section.relatedHref}
                                        className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#C8102E] hover:text-[#1E293B] no-underline transition-colors"
                                    >
                                        <span>{section.relatedLabel}</span>
                                        <span aria-hidden="true">→</span>
                                    </Link>
                                )}
                            </div>

                            <div className="lg:col-span-8 flex flex-col divide-y divide-[#e2e8f0] border-t border-b border-[#e2e8f0] bg-white px-6">
                                {section.items.map((item) => (
                                    <div key={item.q} className="py-6">
                                        <h3
                                            style={{
                                                fontFamily: "'Inter', sans-serif",
                                                fontWeight: 700,
                                                fontSize: '16px',
                                                color: '#1E293B',
                                                textTransform: 'none',
                                                letterSpacing: '0',
                                                lineHeight: 1.4,
                                                marginBottom: '8px',
                                            }}
                                        >
                                            {item.q}
                                        </h3>
                                        <div style={{ fontSize: '15px', color: '#555555', lineHeight: 1.7 }}>
                                            {item.a}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                ))}
            </div>

            {/* 3. Bottom CTA */}
            <section className="w-full px-6 py-16 bg-white">
                <div className="max-w-[1100px] mx-auto bg-[#1a1a1a] text-white p-8 md:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div>
                        <h2
                            style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 900,
                                fontSize: 'clamp(1.7rem, 3vw, 2.4rem)',
                                color: '#ffffff',
                                textTransform: 'uppercase',
                                marginBottom: '8px',
                                lineHeight: 1.05,
                            }}
                        >
                            Ihre Frage war nicht dabei?
                        </h2>
                        <div style={{ fontSize: '15px', color: 'rgba(255,255,255,0.72)', lineHeight: 1.65 }}>
                            Schildern Sie uns Ihren Fall kurz online – unverbindlich und kostenlos.
                        </div>
                    </div>
                    <PageActionButtons primary="booking" bookingLabel="Online Termin buchen" calculatorLabel="Preis berechnen" dark />
                </div>
            </section>

            <Footer />
            <ChatBot />
        </div>
    );
}

