import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // The workspace packages are TypeScript sources.
  transpilePackages: ['@launchreel/db', '@launchreel/storage', '@launchreel/capture'],
  serverExternalPackages: ['pg', 'pg-boss', 'nodemailer', '@aws-sdk/client-s3', '@aws-sdk/s3-request-presigner'],
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
export default config;
