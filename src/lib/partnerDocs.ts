// Partner verification documents — shared constants (safe for client & server)
// Nachweise für die Partner-Prüfung — gemeinsame Konstanten

export const PARTNER_DOCS_BUCKET = 'partner-dokumente';

export const PARTNER_DOC_TYPES = [
    { key: 'gewerbe', label: 'Gewerbeanmeldung' },
    { key: 'sachkunde', label: 'Sachkundenachweis' },
    { key: 'versicherung', label: 'Betriebshaftpflicht-Versicherung' },
] as const;

export type PartnerDocKey = (typeof PARTNER_DOC_TYPES)[number]['key'];

export const PARTNER_DOC_MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export const PARTNER_DOC_MIME_TYPES: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
};

export const PARTNER_DOC_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';

