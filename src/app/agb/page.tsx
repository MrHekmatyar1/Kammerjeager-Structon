import React from 'react';
import Footer from '@/components/layout/Footer';
import AgbContent from '@/components/sections/AgbContent';

export default function AgbPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <div className="w-full flex-grow flex justify-center py-12 md:py-16 px-6">
                <AgbContent />
            </div>
            <Footer />
        </div>
    );
}
