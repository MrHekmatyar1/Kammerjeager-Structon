'use client';

// GoogleAnalytics — loads GA4 strictly AFTER explicit DSGVO/TTDSG cookie consent.
// Usage: set NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX in .env.local / Vercel

import { useEffect, useState } from 'react';
import Script from 'next/script';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const STORAGE_KEY = 'ks_cookie_v7';

export default function GoogleAnalytics() {
    const [consented, setConsented] = useState(false);

    useEffect(() => {
        if (!GA_ID) return;
        const check = () => setConsented(localStorage.getItem(STORAGE_KEY) === 'accepted');
        check();
        const onConsent = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            setConsented(detail === 'accepted');
        };
        window.addEventListener('ks-cookie-consent', onConsent);
        return () => window.removeEventListener('ks-cookie-consent', onConsent);
    }, []);

    if (!GA_ID || !consented) return null;

    return (
        <>
            <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
                strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
                {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', ${JSON.stringify(GA_ID)}, {
                        page_path: window.location.pathname,
                        anonymize_ip: true
                    });
                `}
            </Script>
        </>
    );
}
