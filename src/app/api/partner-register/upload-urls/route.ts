import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ensureDocsBucket } from '@/lib/partnerVerification';
import { checkRateLimit, getClientIp } from '@/lib/security';
import {
    PARTNER_DOCS_BUCKET,
    PARTNER_DOC_TYPES,
    PARTNER_DOC_MAX_BYTES,
    PARTNER_DOC_MIME_TYPES,
} from '@/lib/partnerDocs';

// POST /api/partner-register/upload-urls
// Issues one-time signed upload URLs so the browser can upload the verification
// documents straight into the PRIVATE storage bucket (avoids the serverless body limit).
export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req);
        if (!checkRateLimit(`partner-upload:${ip}`, 10, 15 * 60 * 1000)) {
            return NextResponse.json(
                { error: 'Zu viele Upload-Versuche. Bitte warten Sie einige Minuten.' },
                { status: 429 }
            );
        }

        const { files } = await req.json();

        if (!Array.isArray(files) || files.length !== PARTNER_DOC_TYPES.length) {
            return NextResponse.json({ error: 'Bitte laden Sie alle drei Nachweise hoch.' }, { status: 400 });
        }

        const folder = randomUUID();
        const uploads: { key: string; path: string; token: string }[] = [];

        await ensureDocsBucket();

        for (const doc of PARTNER_DOC_TYPES) {
            const f = files.find((x: any) => x?.key === doc.key);
            if (!f) {
                return NextResponse.json({ error: `${doc.label} fehlt.` }, { status: 400 });
            }
            const ext = PARTNER_DOC_MIME_TYPES[f.type];
            if (!ext) {
                return NextResponse.json({ error: `${doc.label}: Bitte PDF, JPG oder PNG verwenden.` }, { status: 400 });
            }
            if (typeof f.size !== 'number' || f.size <= 0 || f.size > PARTNER_DOC_MAX_BYTES) {
                return NextResponse.json({ error: `${doc.label}: Datei darf maximal 8 MB groß sein.` }, { status: 400 });
            }

            const path = `${folder}/${doc.key}.${ext}`;
            const { data, error } = await supabaseAdmin.storage
                .from(PARTNER_DOCS_BUCKET)
                .createSignedUploadUrl(path);

            if (error || !data) {
                console.error('[partner-register/upload-urls] Error:', error);
                return NextResponse.json({ error: 'Upload konnte nicht vorbereitet werden.' }, { status: 500 });
            }
            uploads.push({ key: doc.key, path, token: data.token });
        }

        return NextResponse.json({ folder, uploads });
    } catch (err) {
        console.error('[partner-register/upload-urls] Error:', err);
        return NextResponse.json({ error: 'Server-Fehler. Bitte versuchen Sie es später erneut.' }, { status: 500 });
    }
}

