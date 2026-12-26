'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { SITE } from '@/lib/site.config';

export default function DatenschutzContent() {
    const router = useRouter();

    return (
        <div className="w-full max-w-[800px] text-[#374151] relative">
            <div className="flex items-center justify-between gap-4 mb-10 border-b border-slate-100 pb-4">
                <h1
                    className="text-4xl md:text-5xl font-black text-[#1E293B] uppercase tracking-tight m-0"
                    style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
                >
                    Datenschutzerklärung
                </h1>
                <button
                    onClick={() => router.back()}
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-transparent border border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-700 transition-colors cursor-pointer flex-shrink-0 translate-x-2 md:translate-x-4"
                    aria-label="Zurück"
                    title="Zurück"
                >
                    <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>

            <div className="space-y-8 text-[15px] leading-relaxed">
                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">1. Datenschutz auf einen Blick</h3>
                    <p className="mb-2"><strong>Allgemeine Hinweise</strong></p>
                    <p>
                        Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren personenbezogenen Daten passiert, wenn Sie diese Website besuchen. Personenbezogene Daten sind alle Daten, mit denen Sie persönlich identifiziert werden können. Ausführliche Informationen zum Thema Datenschutz entnehmen Sie unserer unter diesem Text aufgeführten Datenschutzerklärung.
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">2. Verantwortliche Stelle</h3>
                    <p>
                        Die Betreiber dieser Seiten nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Wir behandeln Ihre personenbezogenen Daten vertraulich und entsprechend der gesetzlichen Datenschutzvorschriften (DSGVO, BDSG, TDDDG) sowie dieser Datenschutzerklärung.
                    </p>
                    <p className="mt-4 mb-2"><strong>Verantwortliche Stelle für die Datenverarbeitung:</strong></p>
                    <p className="mt-2 font-medium">
                        {SITE.name} (Einzelunternehmen)<br />
                        Yehor Kalchuk<br />
                        Drakestr 30<br />
                        12205 Berlin<br />
                        <br />
                        Telefon: {SITE.phone}<br />
                        E-Mail: {SITE.emailContact}
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">3. Hosting &amp; Server-Log-Dateien (Vercel)</h3>
                    <p>
                        Diese Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf unserer Seiten erhebt und speichert der Hoster automatisch Informationen in sogenannten Server-Log-Dateien (Browsertyp und -version, Betriebssystem, Referrer URL, Hostname des zugreifenden Rechners, Uhrzeit der Serveranfrage, IP-Adresse).
                    </p>
                    <p className="mt-2">
                        Die Verarbeitung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der technisch fehlerfreien und sicheren Bereitstellung der Website). Eine Datenübermittlung in die USA erfolgt auf Grundlage geeigneter Garantien (EU-US Data Privacy Framework bzw. Standardvertragsklauseln).
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">4. Datenerfassung über Formulare, ChatBot &amp; Vermittlung</h3>
                    <p>
                        Wenn Sie uns über den Lead-Assistenten, Kontaktformulare oder den ChatBot eine Anfrage senden, verarbeiten wir Ihre Angaben (z. B. Name, Telefonnummer, E-Mail-Adresse, Postleitzahl, Anschrift, Art und Umfang des Befalls) zur Bearbeitung Ihrer Anfrage und zur Vermittlung an geeignete regionale Fachbetriebe. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen / Vertragserfüllung).
                    </p>
                    <p className="mt-2">
                        Kammerjäger Structon fungiert als Vermittlungsplattform. Im Rahmen der Auftragsvermittlung werden zunächst allgemeine Auftragsdaten (Postleitzahl, Schädlingsart, Objekt- und Befallsdaten) aktiven Fachbetrieben in Ihrem Umkreis angezeigt. Erst nachdem ein Fachbetrieb Ihren Auftrag annimmt, erhält dieser Ihre Kontaktdaten (Name, Telefonnummer, E-Mail, Adresse), um mit Ihnen den Termin zu vereinbaren.
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">5. Datenbank, Benutzerkonten &amp; Authentifizierung (Supabase)</h3>
                    <p>
                        Zur Speicherung von Anfragen, Kunden- und Partnerkonten sowie zur Authentifizierung (E-Mail/Passwort und optional Google-Login) nutzen wir Supabase (Supabase Inc.). Die Verarbeitung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des Portals und der Vermittlung) sowie Art. 6 Abs. 1 lit. f DSGVO (sicherer Betrieb).
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">6. Partner-Bewerbung &amp; Prüfung von Nachweisen</h3>
                    <p>
                        Wenn Sie sich als Schädlingsbekämpfungs-Partner bewerben, erheben wir neben Ihren Kontakt- und Unternehmensdaten auch die hochgeladenen Nachweise (Gewerbeanmeldung, Sachkundenachweis, Betriebshaftpflichtversicherung). Diese Dokumente werden in einem nicht-öffentlichen, zugriffsgeschützten Speicherbereich abgelegt und ausschließlich zur manuellen Prüfung Ihrer Berechtigung vor Freischaltung des Partnerkontos verwendet.
                    </p>
                    <p className="mt-2">
                        Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Anbahnung und Durchführung der Partnerschaft). Bei Ablehnung einer Bewerbung oder Beendigung der Partnerschaft werden die Unterlagen gelöscht, sofern keine gesetzlichen Aufbewahrungspflichten entgegenstehen.
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">7. Zahlungsabwicklung für Partner (Stripe)</h3>
                    <p>
                        Für Aufladungen von Plattform-Guthaben sowie optionale automatische Abbuchungen bei Auftragsannahme oder -abschluss durch gewerbliche Partner nutzen wir den Zahlungsdienstleister Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Grand Canal Dock, Dublin, Irland. Zahlungsdaten (z. B. Karten- oder PayPal-Daten) werden direkt durch Stripe verarbeitet und dort bei einer Hinterlegung für Folgeabbuchungen verschlüsselt gespeichert; wir speichern keine vollständigen Kartendaten. Hinterlegte Karten können jederzeit im Partner-Portal entfernt werden. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">8. E-Mail-Versand &amp; Benachrichtigungen (Resend &amp; Telegram)</h3>
                    <p>
                        Für transaktionale E-Mails (z. B. Eingangsbestätigungen, Statusmeldungen an Kunden und Auftragsbenachrichtigungen an Partner) nutzen wir den E-Mail-Dienstleister Resend. Sofern Partner freiwillig eine Telegram Chat-ID hinterlegen, werden Auftragsbenachrichtigungen zusätzlich über die Telegram Bot API versendet (Art. 6 Abs. 1 lit. b bzw. lit. a DSGVO).
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">9. Cookies &amp; Webanalyse (Google Analytics 4)</h3>
                    <p>
                        Technisch notwendige Cookies (insbesondere für die Anmeldung in Kunden-, Partner- und Admin-Bereichen sowie die Speicherung Ihrer Cookie-Auswahl) setzen wir auf Grundlage von § 25 Abs. 2 Nr. 2 TDDDG und Art. 6 Abs. 1 lit. f DSGVO ein.
                    </p>
                    <p className="mt-2">
                        Sofern Sie über unseren Cookie-Hinweis ausdrücklich einwilligen (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG), verwenden wir Google Analytics 4 (Google Ireland Limited) zur statistischen Auswertung der Website-Nutzung mit aktivierter IP-Anonymisierung. Ohne Ihre Zustimmung wird Google Analytics nicht geladen. Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen, indem Sie die gespeicherten Website-Daten in Ihrem Browser löschen.
                    </p>
                </div>

                <div>
                    <h3 className="font-bold text-[#1E293B] mb-2 text-lg">10. Ihre Rechte &amp; Beschwerderecht</h3>
                    <p>
                        Sie haben jederzeit das Recht auf unentgeltliche Auskunft über Ihre gespeicherten personenbezogenen Daten (Art. 15 DSGVO), auf Berichtigung (Art. 16 DSGVO), Löschung (Art. 17 DSGVO), Einschränkung der Verarbeitung (Art. 18 DSGVO), Datenübertragbarkeit (Art. 20 DSGVO) sowie auf Widerspruch gegen Verarbeitungen auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO (Art. 21 DSGVO). Zudem steht Ihnen ein Beschwerderecht bei der zuständigen Datenschutz-Aufsichtsbehörde zu.
                    </p>
                    <p className="mt-2">
                        Wenden Sie sich zur Wahrnehmung Ihrer Rechte jederzeit an: <strong>{SITE.emailContact}</strong>.
                    </p>
                </div>
            </div>
        </div>
    );
}
