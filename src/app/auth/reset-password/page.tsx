'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import Footer from '@/components/layout/Footer';

export default function ResetPasswordPage() {
    const supabase = createClient();
    const router = useRouter();

    const [checking, setChecking] = useState(true);
    const [hasSession, setHasSession] = useState(false);
    const [targetHref, setTargetHref] = useState('/dashboard');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);

    useEffect(() => {
        let mounted = true;

        const checkSession = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!mounted) return;
            if (user) {
                setHasSession(true);
                const isAdmin = user.email?.toLowerCase() === 'edorkalchuk@gmail.com';
                const isKunde = user.user_metadata?.role === 'kunden';
                setTargetHref(isKunde && !isAdmin ? '/kunden' : '/dashboard');
            }
            setChecking(false);
        };

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;
            if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session?.user) {
                setHasSession(true);
                const isAdmin = session.user.email?.toLowerCase() === 'edorkalchuk@gmail.com';
                const isKunde = session.user.user_metadata?.role === 'kunden';
                setTargetHref(isKunde && !isAdmin ? '/kunden' : '/dashboard');
                setChecking(false);
            }
        });

        checkSession();
        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [supabase]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password.length < 8) {
            setError('Das neue Passwort muss mindestens 8 Zeichen lang sein.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Die beiden Passwörter stimmen nicht überein.');
            return;
        }

        setSaving(true);
        try {
            const { error: updateError } = await supabase.auth.updateUser({ password });
            if (updateError) {
                setError(updateError.message || 'Passwort konnte nicht gespeichert werden.');
            } else {
                setDone(true);
            }
        } catch {
            setError('Netzwerkfehler. Bitte versuchen Sie es erneut.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-70px)] flex flex-col justify-between" style={{ background: '#f1f4f8' }}>
            <section className="w-full px-6 py-16 md:py-24 flex justify-center">
                <div className="w-full max-w-[460px] bg-white border border-[#d1d5db] shadow-[0_4px_24px_rgba(0,0,0,0.05)] p-8 md:p-10">
                    <div
                        style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            color: '#C8102E',
                            marginBottom: '10px',
                        }}
                    >
                        Kontozugang
                    </div>

                    <h1
                        style={{
                            fontFamily: "'Barlow Condensed', sans-serif",
                            fontWeight: 900,
                            fontSize: '34px',
                            lineHeight: 1.0,
                            color: '#1E293B',
                            textTransform: 'uppercase',
                            marginBottom: '10px',
                        }}
                    >
                        Neues Passwort festlegen
                    </h1>

                    {checking ? (
                        <div style={{ fontSize: '14px', color: '#64748b', padding: '16px 0' }}>
                            Link wird geprüft …
                        </div>
                    ) : done ? (
                        <div>
                            <div
                                style={{
                                    background: '#f0fdf4',
                                    border: '1px solid #bbf7d0',
                                    color: '#15803d',
                                    padding: '14px',
                                    fontSize: '14px',
                                    lineHeight: 1.6,
                                    marginTop: '14px',
                                    marginBottom: '22px',
                                }}
                            >
                                Ihr Passwort wurde erfolgreich geändert. Sie können Ihr Konto jetzt weiter nutzen.
                            </div>
                            <button
                                type="button"
                                onClick={() => router.push(targetHref)}
                                className="btn-color-hover w-full bg-[#C8102E] text-white border-none py-[13px] text-[14px] font-bold uppercase tracking-[0.08em] cursor-pointer"
                            >
                                Zum Konto
                            </button>
                        </div>
                    ) : !hasSession ? (
                        <div>
                            <div style={{ fontSize: '14px', color: '#475569', lineHeight: 1.65, marginBottom: '22px' }}>
                                Dieser Link zum Zurücksetzen ist ungültig oder abgelaufen. Bitte fordern Sie im Anmeldefenster einen neuen Link an.
                            </div>
                            <div className="flex flex-col gap-3">
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('open-auth-modal'))}
                                    className="btn-color-hover w-full bg-[#C8102E] text-white border-none py-[13px] text-[14px] font-bold uppercase tracking-[0.08em] cursor-pointer"
                                >
                                    Anmeldefenster öffnen
                                </button>
                                <Link
                                    href="/"
                                    className="text-center text-[13px] font-semibold text-[#64748b] hover:text-[#1E293B] no-underline py-2"
                                >
                                    Zur Startseite
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
                            <div style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6, marginBottom: '4px' }}>
                                Bitte vergeben Sie ein neues Passwort mit mindestens 8 Zeichen.
                            </div>

                            {error && (
                                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '11px 14px', fontSize: '13px' }}>
                                    {error}
                                </div>
                            )}

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                                    Neues Passwort <span style={{ color: '#C8102E' }}>*</span>
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', fontSize: '14px', color: '#374151', background: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', borderRadius: 0 }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                                    Passwort wiederholen <span style={{ color: '#C8102E' }}>*</span>
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', fontSize: '14px', color: '#374151', background: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', borderRadius: 0 }}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="btn-color-hover w-full bg-[#C8102E] text-white border-none py-[13px] text-[14px] font-bold uppercase tracking-[0.08em] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                            >
                                {saving ? 'Wird gespeichert …' : 'Passwort speichern'}
                            </button>
                        </form>
                    )}
                </div>
            </section>

            <Footer />
        </div>
    );
}

