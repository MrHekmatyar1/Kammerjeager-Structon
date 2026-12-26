import React from 'react';
import type { Metadata } from 'next';
import Footer from '@/components/layout/Footer';
import PartnerAgbContent from '@/components/sections/PartnerAgbContent';

export const metadata: Metadata = {
    title: 'AGB für Partner | Kammerjäger Structon',
    description: 'Allgemeine Geschäftsbedingungen für unsere Partnerunternehmen und Schädlingsbekämpfer.',
};

export default function PartnerAgbPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <div className="w-full flex-grow flex justify-center py-12 md:py-16 px-6">
                <PartnerAgbContent />
            </div>
            <Footer />
        </div>
    );
}
