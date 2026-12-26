'use client';

import { useEffect } from 'react';

interface NoticeModalProps {
    open: boolean;
    title?: string | undefined;
    message: string;
    onClose: () => void;
}

export default function NoticeModal({ open, title = 'Hinweis', message, onClose }: NoticeModalProps) {
    useEffect(() => {
        if (!open) return;

        document.body.setAttribute('data-modal-open', '1');
        document.body.style.overflow = 'hidden';

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);

        return () => {
            window.removeEventListener('keydown', handleKey);
            document.body.removeAttribute('data-modal-open');
            document.body.style.overflow = '';
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            onClick={onClose}
            className="fixed top-[68px] inset-x-0 bottom-0 h-[calc(100dvh-68px)] bg-slate-900/35 dark:bg-black/55 flex items-center justify-center z-[1100] px-[16px] py-[16px] box-border backdrop-blur-sm"
        >
            <div
                onClick={e => e.stopPropagation()}
                className="relative w-full max-w-[400px] bg-slate-100 dark:bg-[#1a1a1a] border border-slate-300 dark:border-[#2e2e2e] rounded-[14px] shadow-[0_24px_60px_rgba(0,0,0,0.22)] px-[22px] py-[20px]"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Schließen"
                    className="absolute top-[12px] right-[12px] w-[28px] h-[28px] rounded-full bg-transparent border-none text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer flex items-center justify-center transition-colors p-0"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                </button>

                {title && (
                    <div
                        className="font-heading font-black uppercase text-slate-900 dark-header-text tracking-tight pr-[28px]"
                        style={{ fontSize: '19px', lineHeight: 1.15, marginBottom: '8px' }}
                    >
                        {title}
                    </div>
                )}

                <div
                    className="text-slate-700 dark-subtext pr-[12px]"
                    style={{ fontSize: '13.5px', lineHeight: 1.55, margin: 0 }}
                >
                    {message}
                </div>
            </div>
        </div>
    );
}
