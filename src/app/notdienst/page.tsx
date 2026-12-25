import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import ChatBot from '@/components/interactive/ChatBot';
import FAQ from '@/components/sections/FAQ';
import PageActionButtons from '@/components/interactive/PageActionButtons';
import { SITE } from '@/lib/site.config';

export const metadata: Metadata = {
    title: 'Kammerjäger Notdienst – Schnelle Hilfe bei Schädlingsbefall | Kammerjäger Structon',
    description:
        'Akuter Schädlingsbefall? Wir vermitteln schnell lokale Schädlingsbekämpfer in Ihrer Umgebung – bei dringenden Fällen oft innerhalb von 24 Stunden oder am selben Tag.',
    alternates: {
        canonical: `${SITE.url}/notdienst`,
    },
};

const EMERGENCY_CASES = [
    {
        num: '01',
        title: 'Wespen- oder Hornissennest am Haus',
        desc: 'Nester im Rollladenkasten, am Balkon oder direkt über dem Eingang – besonders kritisch für Allergiker und Familien mit Kindern.',
        href: '/schaedlinge/wespennest-entfernen',
    },
    {
        num: '02',
        title: 'Ratten oder Mäuse in Wohnräumen',
        desc: 'Kotspuren, Nageschäden oder Laufgeräusche in Küche, Keller und Vorratsräumen. Schnelles Eingreifen schützt Hygiene und Leitungen.',
        href: '/schaedlinge/ratten-bekaempfen',
    },
    {
        num: '03',
        title: 'Bettwanzen oder Flöhe',
        desc: 'Stiche am Morgen oder Spuren an Matratze und Bettrahmen. Je früher gehandelt wird, desto geringer ist das Risiko einer Ausbreitung in weitere Zimmer.',
        href: '/schaedlinge/bettwanzen-bekaempfen',
    },
    {
        num: '04',
        title: 'Schaben / Kakerlaken',
        desc: 'Schaben vermehren sich rasch und verunreinigen Lebensmittel sowie Arbeitsflächen – in Wohnungen ebenso wie in Gastronomiebetrieben.',
        href: '/schaedlinge/schaben-bekaempfen',
    },
];

const STEPS = [
    {
        num: '01',
        title: 'Anfrage absenden',
        desc: 'Sie wählen den Schädling, geben Ihre Postleitzahl und die Befallsstärke an. Das dauert rund zwei Minuten und ist kostenlos.',
    },
    {
        num: '02',
        title: 'Direkte Weitergabe im Umkreis',
        desc: 'Ihre Anfrage wird sofort an aktive Fachbetriebe in Ihrer Umgebung übermittelt, damit der erste freie Betrieb direkt übernehmen kann.',
    },
    {
        num: '03',
        title: 'Kurzfristige Rückmeldung',
        desc: 'Der ausführende Fachbetrieb meldet sich direkt bei Ihnen, bespricht Dringlichkeit sowie Ablauf und stimmt den Termin ab.',
    },
    {
        num: '04',
        title: 'Einsatz vor Ort',
        desc: 'Vor Beginn erhalten Sie eine klare Preisauskunft. Die Behandlung erfolgt mit zugelassenen Mitteln und auf Wunsch mit schriftlichem Bericht.',
    },
];

const NOTDIENST_FAQS = [
    {
        question: 'Wie schnell ist ein Kammerjäger im Notfall vor Ort?',
        answer: 'In akuten Fällen ist meist ein Termin innerhalb von 24 Stunden möglich. Bei starkem Befall und entsprechender Verfügbarkeit im Umkreis kann der Fachbetrieb oft noch am selben Tag kommen.',
    },
    {
        question: 'Kostet die Online-Anfrage im Notdienst etwas?',
        answer: 'Nein. Ihre Anfrage über Kammerjäger Structon ist kostenlos und unverbindlich. Erst wenn Sie den Fachbetrieb vor Ort beauftragen, entstehen Kosten.',
        href: '/preise',
    },
    {
        question: 'Kommen die Techniker unauffällig zu mir nach Hause?',
        answer: 'Unsere Partner arbeiten diskret und legen Wert darauf, dass der Einsatz für Nachbarn oder Kunden möglichst unauffällig bleibt.',
        href: '/faq#diskretion',
    },
    {
        question: 'Was gilt bei Wespen oder Hornissen am Wochenende?',
        answer: 'Auch am Wochenende können Sie jederzeit eine Online-Anfrage stellen. Beachten Sie bei besonders geschützten Arten wie Hornissen, dass Fachbetriebe zunächst die rechtlichen Voraussetzungen prüfen.',
        href: '/faq',
    },
];

export default function NotdienstPage() {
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
                        <span className="text-[#1E293B] font-medium">Notdienst</span>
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
                        Schädlings-Notdienst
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
                        Schnelle Hilfe bei akutem Befall.
                    </h1>

                    <p
                        style={{
                            fontSize: '17px',
                            lineHeight: 1.7,
                            color: '#475569',
                            maxWidth: '640px',
                            marginBottom: '32px',
                        }}
                    >
                        Wenn Schädlinge plötzlich in Wohnung, Haus oder Betrieb auftreten, zählt eine zügige Lösung.
                        Über unsere Plattform erreicht Ihre Anfrage sofort aktive Fachbetriebe in Ihrer Region – in Notfällen
                        in der Regel innerhalb von 24 Stunden, bei akuter Lage oft noch am selben Tag.
                    </p>

                    <PageActionButtons primary="booking" bookingLabel="Notfall jetzt melden" calculatorLabel="Preis berechnen" />

                    {/* Key facts bar */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14 pt-10 border-t border-[#e5e7eb]">
                        <div>
                            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '22px', textTransform: 'uppercase', color: '#1E293B', marginBottom: '6px' }}>
                                Meist innerhalb von 24 Std.
                            </div>
                            <div style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.65 }}>
                                Bei dringendem Befall und freier Kapazität im Umkreis oft noch am selben Tag.
                            </div>
                        </div>
                        <div>
                            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '22px', textTransform: 'uppercase', color: '#1E293B', marginBottom: '6px' }}>
                                Kostenlose Anfrage
                            </div>
                            <div style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.65 }}>
                                In zwei Minuten online abgesendet – ohne Vorkasse und ohne Verpflichtung.
                            </div>
                        </div>
                        <div>
                            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '22px', textTransform: 'uppercase', color: '#1E293B', marginBottom: '6px' }}>
                                Diskrete Durchführung
                            </div>
                            <div style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.65 }}>
                                Neutrale Fahrzeuge und ruhiges Vorgehen zum Schutz Ihrer Privatsphäre.
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Wann sofort handeln? */}
            <section className="w-full px-6 py-16 md:py-24 border-b border-[#e5e7eb]" style={{ background: '#f1f4f8' }}>
                <div className="max-w-[1100px] mx-auto">
                    <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '12px' }}>
                        Typische Notfälle
                    </div>
                    <h2
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            lineHeight: 1.05,
                            marginBottom: '40px',
                        }}
                    >
                        Wann ein sofortiger Einsatz sinnvoll ist
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {EMERGENCY_CASES.map((item) => (
                            <div
                                key={item.num}
                                className="bg-white border border-[#e2e8f0] p-7 flex flex-col justify-between"
                                style={{ borderTop: '3px solid #C8102E' }}
                            >
                                <div>
                                    <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '28px', color: '#C8102E', lineHeight: 1, marginBottom: '12px' }}>
                                        {item.num}
                                    </div>
                                    <h3
                                        style={{
                                            fontFamily: "'Barlow Condensed', sans-serif",
                                            fontWeight: 900,
                                            fontSize: '22px',
                                            color: '#1E293B',
                                            textTransform: 'uppercase',
                                            marginBottom: '10px',
                                            lineHeight: 1.15,
                                        }}
                                    >
                                        {item.title}
                                    </h3>
                                    <div style={{ fontSize: '15px', color: '#555555', lineHeight: 1.7, marginBottom: '18px' }}>
                                        {item.desc}
                                    </div>
                                </div>
                                <div>
                                    <Link
                                        href={item.href}
                                        className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#1E293B] hover:text-[#C8102E] no-underline transition-colors"
                                    >
                                        <span>Details zu diesem Schädling</span>
                                        <span aria-hidden="true">→</span>
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 3. Ablauf */}
            <section className="w-full bg-white px-6 py-16 md:py-24 border-b border-[#e5e7eb]">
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
                        So läuft der Notdienst ab
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                        {STEPS.map((step) => (
                            <div key={step.num} className="flex flex-col">
                                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '52px', lineHeight: 1, color: '#C8102E' }}>
                                    {step.num}
                                </span>
                                <div className="w-8 h-[3px] bg-[#C8102E] mt-3.5 mb-4" />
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

            {/* 4. Praktische Hinweise bis zum Termin */}
            <section className="w-full px-6 py-16 md:py-20 border-b border-[#e5e7eb]" style={{ background: '#f8fafc' }}>
                <div className="max-w-[1100px] mx-auto">
                    <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#C8102E', marginBottom: '12px' }}>
                        Bis der Techniker kommt
                    </div>
                    <h2
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            lineHeight: 1.05,
                            marginBottom: '32px',
                        }}
                    >
                        Wichtige Erste-Hilfe-Regeln
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white border border-[#e2e8f0] p-7">
                            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '20px', textTransform: 'uppercase', color: '#1E293B', marginBottom: '14px' }}>
                                Was Sie tun sollten
                            </div>
                            <ul className="space-y-3 pl-5 list-disc" style={{ fontSize: '15px', color: '#475569', lineHeight: 1.65 }}>
                                <li>Spuren oder Tiere aus sicherer Entfernung fotografieren – das erleichtert die erste Einschätzung.</li>
                                <li>Offene Lebensmittel und Tierfutter luftdicht verschließen.</li>
                                <li>Kinder und Haustiere vom betroffenen Bereich fernhalten.</li>
                                <li>Zugang zu Keller, Dachboden oder betroffenen Räumen freihalten.</li>
                            </ul>
                        </div>

                        <div className="bg-white border border-[#e2e8f0] p-7" style={{ borderLeft: '3px solid #C8102E' }}>
                            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 900, fontSize: '20px', textTransform: 'uppercase', color: '#1E293B', marginBottom: '14px' }}>
                                Was Sie besser vermeiden
                            </div>
                            <ul className="space-y-3 pl-5 list-disc" style={{ fontSize: '15px', color: '#475569', lineHeight: 1.65 }}>
                                <li>Wespennester nicht selbst verschließen oder mit Wasser und Sprays reizen.</li>
                                <li>Befallene Matratzen oder Möbel bei Bettwanzen nicht durch andere Zimmer tragen.</li>
                                <li>Keine unkontrollierten Hausmittel oder Sprays mischen – das erschwert oft die fachgerechte Bekämpfung.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. FAQ */}
            <div className="w-full px-4 mt-16 md:mt-24 mb-12">
                <FAQ title="Häufige Fragen zum Notdienst" faqs={NOTDIENST_FAQS} />
            </div>

            {/* 6. Bottom CTA */}
            <section className="w-full px-6 py-12">
                <div className="max-w-5xl mx-auto border border-[#e2e8f0] bg-[#f8fafc] p-8 md:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div>
                        <h2
                            style={{
                                fontFamily: "'Barlow Condensed', sans-serif",
                                fontWeight: 900,
                                fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                                color: '#1E293B',
                                textTransform: 'uppercase',
                                marginBottom: '8px',
                                lineHeight: 1.05,
                            }}
                        >
                            Akutes Problem melden
                        </h2>
                        <div style={{ fontSize: '15px', color: '#555555', lineHeight: 1.6 }}>
                            Kostenlos und unverbindlich anfragen – wir leiten Ihr Anliegen direkt weiter.
                        </div>
                    </div>
                    <PageActionButtons primary="booking" bookingLabel="Online Termin buchen" calculatorLabel="Preis berechnen" />
                </div>
            </section>

            <Footer />
            <ChatBot />
        </div>
    );
}
