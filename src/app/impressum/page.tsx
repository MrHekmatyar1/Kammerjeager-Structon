import React from 'react';
import Footer from '@/components/layout/Footer';
import ImpressumContent from '@/components/sections/ImpressumContent';

export default function ImpressumPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col items-center w-full overflow-x-hidden">
            <section className="w-full flex-grow flex justify-center py-12 md:py-16 px-6">
                <ImpressumContent />
            </section>
            <Footer />
        </div>
    );
}
