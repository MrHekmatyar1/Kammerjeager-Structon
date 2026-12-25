'use client';

import { useState } from 'react';
import PriceCalculator from '@/components/interactive/PriceCalculator';

interface PageActionButtonsProps {
    primary?: 'booking' | 'calculator';
    bookingLabel?: string;
    calculatorLabel?: string;
    dark?: boolean;
}

export default function PageActionButtons({
    primary = 'booking',
    bookingLabel = 'Online Termin buchen',
    calculatorLabel = 'Preis berechnen',
    dark = false,
}: PageActionButtonsProps) {
    const [calcOpen, setCalcOpen] = useState(false);

    const openBooking = () => {
        window.dispatchEvent(new CustomEvent('open-quiz-modal'));
    };

    const redBtnClass =
        'btn-color-hover bg-[#C8102E] text-white rounded-none font-black uppercase whitespace-nowrap inline-flex items-center justify-center text-[14px] px-[34px] py-[16px] leading-none cursor-pointer border border-transparent';

    const outlineBtnClass = dark
        ? 'bg-transparent text-white hover:bg-white hover:text-[#1a1a1a] rounded-none font-bold uppercase whitespace-nowrap inline-flex items-center justify-center text-[14px] px-[30px] py-[16px] leading-none cursor-pointer border border-white/35 transition-colors'
        : 'bg-white text-[#1E293B] hover:bg-[#1E293B] hover:text-white rounded-none font-bold uppercase whitespace-nowrap inline-flex items-center justify-center text-[14px] px-[30px] py-[16px] leading-none cursor-pointer border border-[#1E293B] transition-colors';

    return (
        <>
            <div className="flex flex-wrap items-center gap-3">
                {primary === 'calculator' ? (
                    <>
                        <button type="button" onClick={() => setCalcOpen(true)} className={redBtnClass}>
                            {calculatorLabel}
                        </button>
                        <button type="button" onClick={openBooking} className={outlineBtnClass}>
                            {bookingLabel}
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" onClick={openBooking} className={redBtnClass}>
                            {bookingLabel}
                        </button>
                        <button type="button" onClick={() => setCalcOpen(true)} className={outlineBtnClass}>
                            {calculatorLabel}
                        </button>
                    </>
                )}
            </div>

            <PriceCalculator open={calcOpen} onClose={() => setCalcOpen(false)} />
        </>
    );
}

