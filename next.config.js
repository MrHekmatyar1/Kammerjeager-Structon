/** @type {import('next').NextConfig} */
const nextConfig = {
    poweredByHeader: false,
    allowedDevOrigins: [
        '192.168.0.30',
        '192.168.0.237',
        '192.168.56.1',
        '26.29.105.209',
    ],
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
                    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
                    { key: 'X-DNS-Prefetch-Control', value: 'on' },
                ],
            },
        ];
    },
};

export default nextConfig;
