import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import ChatBot from '@/components/interactive/ChatBot';
import FAQ from '@/components/sections/FAQ';
import PageActionButtons from '@/components/interactive/PageActionButtons';
import { SITE } from '@/lib/site.config';

export const metadata: Metadata = {
    title: 'Kammerjäger Kosten & Preise – Transparente Übersicht | Kammerjäger Structon',
    description:
        'Was kostet ein Kammerjäger? Alle Preisfaktoren, unverbindliche Richtwerte nach Schädlingsart und wie Sie vor Beginn ein klares Festpreis-Angebot erhalten.',
    alternates: {
        canonical: `${SITE.url}/preise`,
    },
};

const PRICING_STEPS = [
    {
        num: '01',
        title: 'Kostenlose Anfrage',
        desc: 'Sie beschreiben Schädlingsart, Räume und Befallsstärke über unser Formular. Die Vermittlung über Kammerjäger Structon ist für Sie kostenlos.',
    },
    {
        num: '02',
        title: 'Einschätzung durch den Fachbetrieb',
        desc: 'Ein lokaler Fachbetrieb prüft Ihre Angaben und klärt bei Bedarf Rückfragen telefonisch oder bei einem Termin vor Ort.',
    },
    {
        num: '03',
        title: 'Klarer Preis vor Beginn',
        desc: 'Bevor die Bekämpfung startet, nennt Ihnen der Fachbetrieb die konkreten Kosten oder einen verbindlichen Festpreis.',
    },
    {
        num: '04',
        title: 'Sie entscheiden ohne Druck',
        desc: 'Sie beauftragen den Einsatz erst, wenn Sie mit dem Angebot einverstanden sind. Keine versteckten Positionen.',
    },
];

const COST_FACTORS = [
    {
        title: 'Art des Schädlings',
        desc: 'Die Bekämpfung eines einzelnen Wespennests erfordert andere Mittel und weniger Zeit als eine mehrstufige Behandlung gegen Bettwanzen oder Ratten.',
    },
    {
        title: 'Befallsstärke & Fläche',
        desc: 'Ein früh erkannter Befall in einem einzelnen Zimmer ist deutlich günstiger zu beseitigen als eine Ausbreitung über mehrere Räume oder Etagen.',
    },
    {
        title: 'Zugänglichkeit',
        desc: 'Schwer erreichbare Bereiche wie Rollladenkästen, Dachböden, Hohlräume oder Schächte erhöhen den Arbeitsaufwand.',
    },
    {
        title: 'Anzahl der Einsätze',
        desc: 'Während Ameisen oder Wespen oft in einem Termin erledigt sind, benötigen Bettwanzen, Schaben oder Nager je nach Lage ein bis zwei Nachkontrollen.',
    },
];

// Konsistent mit BASE_PRICES in PriceCalculator.tsx (1 Raum, leichter Befall, leichter Zugang)
const PRICE_GUIDE: { pest: string; href: string; range: string; note: string }[] = [
    { pest: 'Ameisen', href: '/schaedlinge/ameisen-bekaempfen', range: 'ab ca. 120 €', note: 'Gel- oder Köderverfahren, meist 1 Einsatz' },
    { pest: 'Wespen', href: '/schaedlinge/wespennest-entfernen', range: 'ab ca. 135 €', note: 'Je nach Lage des Nests und Zugänglichkeit' },
    { pest: 'Mäuse', href: '/schaedlinge/maeuse-bekaempfen', range: 'ab ca. 170 €', note: 'Köderboxen, Befallsanalyse und Kontrolle' },
    { pest: 'Flöhe', href: '/#anfrage', range: 'ab ca. 180 €', note: 'Abhängig von Raumzahl und Bodenbelag' },
    { pest: 'Ratten', href: '/schaedlinge/ratten-bekaempfen', range: 'ab ca. 245 €', note: 'Inkl. Befallsermittlung und Nachkontrolle' },
    { pest: 'Bettwanzen', href: '/schaedlinge/bettwanzen-bekaempfen', range: 'ab ca. 320 €', note: 'Meist mehrstufige Behandlung erforderlich' },
    { pest: 'Schaben / Kakerlaken', href: '/schaedlinge/schaben-bekaempfen', range: 'ab ca. 355 €', note: 'Gelverfahren und Monitoring' },
    { pest: 'Taubenabwehr', href: '/schaedlinge/taubenabwehr', range: 'ab ca. 405 €', note: 'Stark abhängig von Fläche und Montageart' },
];

const PRICING_FAQS = [
    {
        question: 'Warum gibt es auf der Website keine verbindlichen Einheitspreise?',
        answer: 'Ein und derselbe Schädling kann völlig unterschiedlichen Aufwand bedeuten – etwa ein frei hängendes Wespennest am Schuppen im Vergleich zu einem Nest im Dachkasten. Ein seriöser Preis lässt sich erst nach konkreter Einschätzung nennen.',
    },
    {
        question: 'Kostet mich die Anfrage über Kammerjäger Structon etwas?',
        answer: 'Nein. Für Kundinnen und Kunden ist die Anfrage und Vermittlung kostenlos und unverbindlich.',
    },
    {
        question: 'Übernimmt der Vermieter die Kosten für den Kammerjäger?',
        answer: 'In vielen Fällen ja – sofern der Befall nicht vom Mieter selbst verschuldet wurde (z. B. Ratten im Keller oder bauliche Mängel). Sprechen Sie den Einsatz nach Möglichkeit vorab mit Vermieter oder Hausverwaltung ab.',
        href: '/faq#preise',
    },
    {
        question: 'Erhalte ich eine ordentliche Rechnung für Vermieter oder Versicherung?',
        answer: 'Ja. Der ausführende Fachbetrieb stellt eine nachvollziehbare Rechnung aus und dokumentiert auf Wunsch die durchgeführten Maßnahmen.',
        href: '/faq',
    },
];

export default function PreisePage() {
    return (
        <div className="min-h-screen bg-white flex flex-col w-full overflow-x-hidden">
            {/* 1. Hero / Intro */}
            <section className="w-full bg-white border-b border-[#e5e7eb] px-6 pt-12 pb-16 md:pt-20 md:pb-24">
                <div className="max-w-[1100px] mx-auto">
                    <nav aria-label="Breadcrumb" className="text-[13px] text-[#64748b] mb-8 flex items-center gap-2">
                        <Link href="/" className="text-[#64748b] hover:text-[#C8102E] no-underline transition-colors">
                            Startseite
                        </Link>
                        <span>/</span>
                        <span className="text-[#1E293B] font-medium">Preise</span>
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
                        Preise &amp; Transparenz
                    </div>

                    <h1
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(2.4rem, 5.5vw, 4.4rem)',
                            lineHeight: 0.98,
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            letterSpacing: '-0.02em',
                            marginBottom: '22px',
                            maxWidth: '820px',
                        }}
                    >
                        Was kostet ein Kammerjäger?
                    </h1>

                    <p
                        style={{
                            fontSize: '17px',
                            lineHeight: 1.7,
                            color: '#475569',
                            maxWidth: '660px',
                            marginBottom: '32px',
                        }}
                    >
                        Wir arbeiten nicht mit unrealistischen Lockpreisen, die vor Ort plötzlich vervielfacht werden.
                        Ihre Anfrage bei uns ist kostenlos und unverbindlich – der Fachbetrieb nennt Ihnen vor Beginn
                        der Arbeiten einen klaren Preis auf Basis Ihrer konkreten Situation.
                    </p>

                    <PageActionButtons
                        primary="calculator"
                        calculatorLabel="Richtpreis berechnen"
                        bookingLabel="Online Termin buchen"
                    />
                </div>
            </section>

            {/* 2. So entsteht der Preis */}
            <section className="w-full px-6 py-16 md:py-24 border-b border-[#e5e7eb]" style={{ background: '#f1f4f8' }}>
                <div className="max-w-[1100px] mx-auto">
                    <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '12px' }}>
                        Ablauf
                    </div>
                    <h2
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            lineHeight: 1.05,
                            marginBottom: '48px',
                        }}
                    >
                        So erhalten Sie ein faires Angebot
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {PRICING_STEPS.map((step) => (
                            <div key={step.num} className="bg-white border border-[#e2e8f0] p-6 flex flex-col">
                                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '42px', lineHeight: 1, color: '#C8102E' }}>
                                    {step.num}
                                </span>
                                <div className="w-8 h-[3px] bg-[#C8102E] mt-3 mb-4" />
                                <h3
                                    style={{
                                        fontFamily: "'Barlow Condensed', sans-serif",
                                        fontWeight: 900,
                                        fontSize: '20px',
                                        color: '#1E293B',
                                        textTransform: 'uppercase',
                                        marginBottom: '10px',
                                        lineHeight: 1.15,
                                    }}
                                >
                                    {step.title}
                                </h3>
                                <div style={{ fontSize: '14px', color: '#555555', lineHeight: 1.7 }}>
                                    {step.desc}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 3. Orientierungswerte */}
            <section className="w-full bg-white px-6 py-16 md:py-24 border-b border-[#e5e7eb]">
                <div className="max-w-[1100px] mx-auto">
                    <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '12px' }}>
                        Orientierung
                    </div>
                    <h2
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            lineHeight: 1.05,
                            marginBottom: '14px',
                        }}
                    >
                        Typische Richtwerte nach Schädlingsart
                    </h2>
                    <p style={{ fontSize: '15px', color: '#64748b', lineHeight: 1.65, maxWidth: '680px', marginBottom: '36px' }}>
                        Unverbindliche Orientierungswerte für einen einfachen Befall in einem gut zugänglichen Bereich.
                        Für eine genauere Schätzung nach Raumzahl und Befallsstärke nutzen Sie unseren Preisrechner.
                    </p>

                    <div className="border border-[#e2e8f0] overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0]">
                                    <th className="py-3.5 px-5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#64748b]">Schädling</th>
                                    <th className="py-3.5 px-5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#64748b]">Richtwert</th>
                                    <th className="py-3.5 px-5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#64748b]">Hinweis</th>
                                    <th className="py-3.5 px-5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#64748b] text-right">Info</th>
                                </tr>
                            </thead>
                            <tbody>
                                {PRICE_GUIDE.map((row, idx) => (
                                    <tr key={row.pest} className={idx < PRICE_GUIDE.length - 1 ? 'border-b border-[#f1f5f9]' : ''}>
                                        <td className="py-4 px-5 text-[15px] font-bold text-[#1E293B]">{row.pest}</td>
                                        <td className="py-4 px-5 text-[15px] font-extrabold text-[#C8102E] whitespace-nowrap">{row.range}</td>
                                        <td className="py-4 px-5 text-[14px] text-[#555555]">{row.note}</td>
                                        <td className="py-4 px-5 text-right whitespace-nowrap">
                                            <Link
                                                href={row.href}
                                                className="text-[14px] font-semibold text-[#1E293B] hover:text-[#C8102E] no-underline transition-colors"
                                            >
                                                {row.href.startsWith('/schaedlinge/') ? 'Details →' : 'Anfragen →'}
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-8">
                        <PageActionButtons
                            primary="calculator"
                            calculatorLabel="Eigenen Fall berechnen"
                            bookingLabel="Unverbindlich anfragen"
                        />
                    </div>
                </div>
            </section>

            {/* 4. Preisfaktoren + Hinweis gegen Lockpreise */}
            <section className="w-full px-6 py-16 md:py-24 border-b border-[#e5e7eb]" style={{ background: '#f8fafc' }}>
                <div className="max-w-[1100px] mx-auto">
                    <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '12px' }}>
                        Einflussfaktoren
                    </div>
                    <h2
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)',
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            lineHeight: 1.05,
                            marginBottom: '36px',
                        }}
                    >
                        Wovon hängen die Kosten ab?
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                        {COST_FACTORS.map((item) => (
                            <div key={item.title} className="bg-white border border-[#e2e8f0] p-6">
                                <h3
                                    style={{
                                        fontFamily: "'Barlow Condensed', sans-serif",
                                        fontWeight: 900,
                                        fontSize: '20px',
                                        color: '#1E293B',
                                        textTransform: 'uppercase',
                                        marginBottom: '8px',
                                    }}
                                >
                                    {item.title}
                                </h3>
                                <div style={{ fontSize: '14px', color: '#555555', lineHeight: 1.7 }}>
                                    {item.desc}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="bg-white border border-[#e2e8f0] p-7" style={{ borderLeft: '4px solid #C8102E' }}>
                        <h3
                            style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 900,
                                fontSize: '22px',
                                color: '#1E293B',
                                textTransform: 'uppercase',
                                marginBottom: '10px',
                            }}
                        >
                            Woran Sie seriöse Angebote erkennen
                        </h3>
                        <div style={{ fontSize: '15px', color: '#475569', lineHeight: 1.7 }}>
                            Lassen Sie sich vor Beginn der Arbeiten immer eine klare Preisauskunft geben, bestehen Sie auf
                            einer ordentlichen Rechnung mit ausgewiesenen Leistungen und achten Sie auf Nachweise wie
                            Gewerbeanmeldung und Sachkunde. Extrem niedrige Pauschalpreise wie „ab 29 €“ führen in der Praxis
                            häufig zu hohen Zuschlägen für Anfahrt, Material oder Notdienst.
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. FAQ */}
            <div className="w-full px-4 mt-16 md:mt-24 mb-12">
                <FAQ title="Häufige Fragen zu Kosten & Preisen" faqs={PRICING_FAQS} />
            </div>

            <Footer />
            <ChatBot />
        </div>
    );
}

