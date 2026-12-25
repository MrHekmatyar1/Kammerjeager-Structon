'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Briefcase, Settings, CreditCard, Shield, LogOut } from 'lucide-react';

// ─── PLZ Setup Modal ──────────────────────────────────────────────────────────
// Shown after Google OAuth when a partner hasn't set their home PLZ yet.
function PlzSetupModal({ onSaved }: { onSaved: () => void }) {
    const [plz, setPlz] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = plz.trim();
        if (!/^\d{5}$/.test(trimmed)) {
            setError('Bitte geben Sie eine gültige 5-stellige Postleitzahl ein.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            const res = await fetch('/api/partner/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    service_plz: trimmed,
                }),
            });
            if (res.ok) {
                onSaved();
            } else {
                const d = await res.json();
                setError(d.error || 'Fehler beim Speichern.');
            }
        } catch {
            setError('Netzwerkfehler. Bitte versuchen Sie es erneut.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 99999,
            background: 'rgba(15,23,42,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px',
            backdropFilter: 'blur(4px)',
        }}>
            <div style={{
                background: '#fff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: '400px',
                overflow: 'hidden',
                boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
            }}>
                {/* Header */}
                <div style={{ background: '#0f172a', padding: '20px 24px' }}>
                    <div style={{
                        fontSize: '10px', color: '#94a3b8', fontWeight: 700,
                        letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '6px',
                    }}>
                        Kammerjäger Structon · Partner-Portal
                    </div>
                    <div style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        fontSize: '22px', fontWeight: 900,
                        color: '#fff', lineHeight: 1.1, textTransform: 'uppercase',
                    }}>
                        Ihr Einsatzgebiet
                    </div>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'grid', gap: '16px' }}>
                    <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                        Um Ihnen passende Aufträge zuzuweisen, benötigen wir Ihre <strong style={{ color: '#0f172a' }}>Heimat-Postleitzahl</strong>.
                        Sie erhalten dann Aufträge im Umkreis von <strong style={{ color: '#0f172a' }}>4 km</strong> davon.
                    </p>

                    <div style={{ display: 'grid', gap: '6px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>
                            Ihre Postleitzahl (PLZ) <span style={{ color: '#0f172a' }}>*</span>
                        </label>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            placeholder="z.B. 10115"
                            value={plz}
                            onChange={e => { setPlz(e.target.value.replace(/\D/g, '')); setError(''); }}
                            autoFocus
                            style={{
                                padding: '10px 14px',
                                border: `1.5px solid ${error ? '#0f172a' : '#d1d5db'}`,
                                borderRadius: '6px',
                                fontSize: '16px',
                                fontWeight: 600,
                                letterSpacing: '0.1em',
                                outline: 'none',
                                fontFamily: 'inherit',
                                color: '#0f172a',
                                transition: 'border-color 0.15s',
                            }}
                        />
                        {error && (
                            <p style={{ fontSize: '12px', color: '#0f172a', margin: 0, fontWeight: 500 }}>{error}</p>
                        )}
                    </div>

                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 14px' }}>
                        <div style={{ fontSize: '12px', color: '#475569', lineHeight: 1.5 }}>
                            <strong style={{ color: '#0f172a' }}>Info:</strong> Sie können Ihr Einsatzgebiet später in den Einstellungen anpassen.
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={saving || plz.length !== 5}
                        style={{
                            background: plz.length === 5 && !saving ? '#0f172a' : '#cbd5e1',
                            color: '#fff',
                            border: 'none',
                            padding: '12px 20px',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontWeight: 700,
                            cursor: plz.length === 5 && !saving ? 'pointer' : 'not-allowed',
                            fontFamily: "'Barlow Condensed', sans-serif",
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            transition: 'background 0.2s',
                        }}
                    >
                        {saving ? 'Wird gespeichert...' : 'Einsatzgebiet speichern →'}
                    </button>
                </form>
            </div>
        </div>
    );
}
// ─────────────────────────────────────────────────────────────────────────────

// Shown to partners whose documents have not been approved yet
function VerificationNotice() {
    return (
        <div className="px-[16px] py-[14px] rounded-[8px] mb-[24px] text-[14px] leading-[1.6] border bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-900">
            <strong className="block mb-[4px]">Ihr Konto ist noch nicht freigeschaltet</strong>
            Wir schalten Sie frei, sobald wir Ihre Nachweise (Gewerbeanmeldung, Sachkundenachweis, Haftpflichtversicherung) geprüft haben. Noch nichts eingereicht?{' '}
            <Link href="/fuer-schaedlingsbekaempfer#anmelden" className="font-bold underline text-inherit">Jetzt Nachweise hochladen</Link>
            {' '}– bitte mit derselben E-Mail-Adresse wie bei Ihrem Login.
        </div>
    );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [credits, setCredits] = useState(0);
    const [verified, setVerified] = useState(true);
    const [showPlzModal, setShowPlzModal] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const router = useRouter();
    const pathname = usePathname();
    const supabase = createClient();

    useEffect(() => {
        const checkUser = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push('/');
                setTimeout(() => window.dispatchEvent(new CustomEvent('open-auth-modal')), 500);
            } else {
                setUser(session.user);
                
                // Проверка на роль клиента
                if (session.user.user_metadata?.role === 'kunden' && session.user.email?.toLowerCase() !== 'edorkalchuk@gmail.com') {
                    router.push('/kunden');
                    return;
                }

                try {
                    const res = await fetch('/api/partner/settings');
                    if (res.ok) {
                        const data = await res.json();
                        const master = data.master;
                        setVerified(data.verified !== false);
                        setCredits(master?.credits || 0);
                        // Show PLZ modal if no PLZ has been set yet
                        const hasPlz = master?.plz_bereiche && master.plz_bereiche.length > 0 && master.plz_bereiche[0]?.trim();
                        if (!hasPlz) setShowPlzModal(true);
                    } else {
                        // Fallback if API fails
                        setShowPlzModal(true);
                    }
                } catch (err) {
                    console.error('Failed to fetch settings', err);
                    setShowPlzModal(true);
                }
            }
            setLoading(false);
        };
        checkUser();
    }, [router, supabase]);

    useEffect(() => { setDrawerOpen(false); }, [pathname]);

    if (loading) return (
        <div className="min-h-[calc(100vh-70px)] bg-slate-100 dark:bg-[#121212] dark-dotted-bg transition-colors flex items-center justify-center">
            <div className="text-slate-500 dark-subtext text-[15px] font-bold tracking-widest uppercase">Lädt<span className="loading-dots"><span></span><span></span><span></span></span></div>
        </div>
    );
    if (!user) return null;


    const navItems = [
        { name: 'Neue Aufträge', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Meine Aufträge', href: '/dashboard/orders', icon: Briefcase },
        { name: 'Einstellungen', href: '/dashboard/settings', icon: Settings },
        { name: 'Abrechnung', href: '/dashboard/billing', icon: CreditCard },
    ];

    if (user?.email?.toLowerCase() === 'edorkalchuk@gmail.com') {
        navItems.push({ name: 'Admin CRM', href: '/admin', icon: Shield });
    }

    const NavLinks = () => (
        <nav className="flex flex-col gap-2 px-4">
            {navItems.map(item => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                    <Link key={item.name} href={item.href} className={`
                        flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-bold whitespace-nowrap transition-colors
                        ${active 
                            ? 'bg-slate-200 dark:bg-[#2a2a2a] text-slate-900 dark:text-white' 
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#222222] hover:text-slate-900 dark:hover:text-white'
                        }
                    `}>
                        <Icon size={20} />
                        {item.name}
                    </Link>
                );
            })}
            <button
                onClick={async () => { await supabase.auth.signOut(); router.push('/'); }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#222222] hover:text-slate-900 dark:hover:text-white transition-colors bg-transparent border-none cursor-pointer mt-2 w-full text-left"
            >
                <LogOut size={20} />
                Abmelden
            </button>
        </nav>
    );

    return (
        <div className="min-h-[calc(100vh-70px)] bg-slate-100 dark:bg-[#121212] dark-dotted-bg transition-colors">

            {/* PLZ Setup Modal — shown when partner has no PLZ set */}
            {showPlzModal && <PlzSetupModal onSaved={() => setShowPlzModal(false)} />}

            {/* ══════════════════════════════════════
                MOBILE ONLY
            ══════════════════════════════════════ */}
            <div className="md:hidden">

                <button
                    onClick={() => setDrawerOpen(o => !o)}
                    aria-label="Menü"
                    className={`
                        dashboard-drawer-toggle fixed top-[68px] left-[20px] z-[9998] w-[44px] h-[38px] flex items-center justify-center pb-1
                        bg-white dark:bg-[#111111] border border-t-0 border-slate-200 dark:border-[#2a2a2a] rounded-b-[22px] cursor-pointer
                        shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1)] transition-all duration-200
                        ${drawerOpen ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}
                    `}
                >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" className="text-slate-600 dark-header-text stroke-[2.5px] stroke-linecap-round stroke-linejoin-round transition-transform duration-200" style={{ transform: drawerOpen ? 'rotate(180deg)' : 'none' }}>
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                </button>

                <div
                    onClick={() => setDrawerOpen(false)}
                    style={{
                        position: 'fixed', inset: 0,
                        background: 'rgba(0,0,0,0.35)',
                        zIndex: 9996,
                        opacity: drawerOpen ? 1 : 0,
                        pointerEvents: drawerOpen ? 'auto' : 'none',
                        transition: 'opacity 0.2s',
                    }}
                />

                <div className={`
                    fixed top-[68px] left-0 w-max min-w-[205px] max-w-[calc(100vw-32px)] z-[9997]
                    bg-white dark:bg-[#111111] border-r border-b border-slate-200 dark:border-[#2a2a2a] rounded-br-[16px]
                    shadow-[4px_8px_24px_rgba(0,0,0,0.15)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
                    ${drawerOpen ? 'translate-y-0' : '-translate-y-[120%]'}
                `}>
                    <div className="px-[18px] py-[18px] pb-[12px] border-b border-slate-100 dark:border-[#1a1a1a]">
                        <div className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.08em] mb-1">Partner-Portal</div>
                        <div className="text-[14px] font-bold text-slate-900 dark-header-text whitespace-nowrap">{user.email}</div>
                    </div>
                    <div className="pb-[12px]">
                        <NavLinks />
                    </div>
                </div>

                <main className="pt-[40px] px-[16px] pb-[40px]">
                    {!verified && <VerificationNotice />}
                    {children}
                </main>
            </div>

            {/* ══════════════════════════════════════
                DESKTOP: classic sidebar layout
            ══════════════════════════════════════ */}
            <div className="hidden md:flex">
                <aside className="w-[250px] bg-white dark:bg-[#111111] border-r border-slate-300 dark:border-[#2a2a2a] py-[24px] min-h-[calc(100vh-70px)] shrink-0 transition-colors">
                    <div className="px-[24px] mb-[24px]">
                        <div className="text-[13px] text-slate-500 font-semibold uppercase tracking-[0.05em] mb-[8px]">Partner-Portal</div>
                        <div className="text-[15px] font-bold text-slate-900 dark-header-text break-all mb-[4px]">{user.email}</div>
                    </div>
                    <NavLinks />
                </aside>
                <main className="flex-1 p-[32px] min-w-0">
                    <div className="max-w-[1000px] mx-auto">
                        {!verified && <VerificationNotice />}
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
