'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export type FAQItem = {
    question: string;
    answer: string;
    href?: string;
    linkLabel?: string;
};

export const defaultFaqs: FAQItem[] = [
    {
        question: "Wie schnell können Sie vor Ort sein?",
        answer: "In Notfällen sind wir in der Regel innerhalb von 24 Stunden bei Ihnen vor Ort. Bei extremem Befall können wir oft auch am selben Tag reagieren, um den Schaden zu minimieren.",
        href: "/notdienst",
    },
    {
        question: "Sind die eingesetzten Mittel gefährlich für Haustiere?",
        answer: "Wir verwenden, wo immer möglich, umweltfreundliche und haustierverträgliche Mittel. Bei bestimmten Behandlungen erhalten Sie von uns genaue Anweisungen, wann die Räume wieder sicher betreten werden können.",
        href: "/faq#sicherheit",
    },
    {
        question: "Wie diskret arbeiten Ihre Techniker?",
        answer: "Unsere Techniker kommen in neutralen Fahrzeugen ohne auffällige Werbung. Wir legen größten Wert auf Diskretion, um Ihren Ruf bei Nachbarn oder Kunden zu schützen.",
        href: "/faq#diskretion",
    },
    {
        question: "Bieten Sie auch regelmäßige Kontrollen für Unternehmen an?",
        answer: "Ja, wir bieten maßgeschneiderte Präventionsverträge für Unternehmen an, die regelmäßige Inspektionen und Monitorings umfassen, um einen Befall von vornherein zu verhindern.",
        href: "/geschaeftskunden",
    },
    {
        question: "Muss ich während der Behandlung das Haus verlassen?",
        answer: "Das hängt von der Art des Befalls und den eingesetzten Mitteln ab. Bei vielen Behandlungen können Sie im Haus bleiben, bei bestimmten Begasungen müssen die Räume für einige Stunden geräumt werden.",
        href: "/faq#behandlung",
    },
    {
        question: "Was kostet ein Kammerjäger-Einsatz?",
        answer: "Die Kosten variieren je nach Art und Schwere des Befalls. Wir bieten transparente Festpreise nach einer ersten Analyse an. Zögern Sie nicht, uns für ein unverbindliches Angebot zu kontaktieren.",
        href: "/preise",
    }
];

interface FAQProps {
    faqs?: FAQItem[];
    title?: string;
}

export default function FAQ({ faqs = defaultFaqs, title = "Häufig gestellte Fragen" }: FAQProps) {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const toggleOpen = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    // Split FAQs into two columns for desktop
    const mid = Math.ceil(faqs.length / 2);
    const leftFaqs = faqs.slice(0, mid);
    const rightFaqs = faqs.slice(mid);

    const renderItem = (faq: FAQItem, actualIdx: number) => {
        const isOpen = openIndex === actualIdx;
        return (
            <div key={actualIdx} className="mb-4">
                <button
                    onClick={() => toggleOpen(actualIdx)}
                    className={`w-full flex items-center justify-between text-left py-4 px-2 md:px-4 transition-all duration-200 cursor-pointer
                        ${isOpen ? 'border border-white/40' : 'border-b border-white/20 hover:border-white/50'}`}
                >
                    <span className="font-semibold text-sm md:text-base pr-4">{faq.question}</span>
                    <motion.div
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="shrink-0"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                    </motion.div>
                </button>
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                        >
                            <div className="p-4 pt-4 pb-6 text-white/70 text-sm md:text-base leading-relaxed">
                                <div>{faq.answer}</div>
                                {faq.href && (
                                    <div className="mt-3">
                                        <Link
                                            href={faq.href}
                                            className="group inline-flex items-center gap-1.5 text-white hover:text-[#C8102E] no-underline font-medium transition-colors"
                                            style={{ fontSize: 'inherit', lineHeight: 'inherit' }}
                                        >
                                            <span className="underline underline-offset-4 decoration-white/35 group-hover:decoration-[#C8102E]">
                                                {faq.linkLabel || 'Mehr erfahren'}
                                            </span>
                                            <span aria-hidden="true">→</span>
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    };

    return (
        <section className="w-full max-w-5xl mx-auto bg-[#1a1a1a] text-white py-12 px-6 md:py-16 md:px-12">
            <div className="w-full">
                <h2 className="text-3xl md:text-4xl font-black mb-10 tracking-tight">{title}</h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-0">
                    <div className="flex flex-col">
                        {leftFaqs.map((faq, idx) => renderItem(faq, idx))}
                    </div>
                    <div className="flex flex-col">
                        {rightFaqs.map((faq, idx) => renderItem(faq, idx + mid))}
                    </div>
                </div>
            </div>
        </section>
    );
}
