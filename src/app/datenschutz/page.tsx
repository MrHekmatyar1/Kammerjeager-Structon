import React from 'react';
import Footer from '@/components/layout/Footer';
import DatenschutzContent from '@/components/sections/DatenschutzContent';

export default function DatenschutzPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <div className="w-full flex-grow flex justify-center py-12 md:py-16 px-6">
                <DatenschutzContent />
            </div>
            <Footer />
        </div>
    );
}
