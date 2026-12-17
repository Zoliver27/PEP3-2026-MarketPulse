import path from 'node:path';
import dotenv from 'dotenv';
dotenv.config({ path: process.env.ENV_FILE ?? path.resolve(process.cwd(), '../../.env') });

function numberFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// SMTP_PASS is the preferred name. SMTP_PASSWORD remains supported for compatibility.
const smtpPassword = process.env.SMTP_PASS ?? process.env.SMTP_PASSWORD ?? '';

export const env = {
  port: numberFromEnv(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  binanceRestUrl: process.env.BINANCE_REST_URL ?? 'https://data-api.binance.vision',
  binanceStreamUrl: process.env.BINANCE_STREAM_URL ?? 'wss://data-stream.binance.vision/stream',
  frankfurterApiUrl: process.env.FRANKFURTER_API_URL ?? 'https://api.frankfurter.dev/v2',
  marketCacheTtlMs: numberFromEnv(process.env.MARKET_CACHE_TTL_MS, 10_000),
  sqlAuthMode: process.env.SQL_AUTH_MODE?.trim().toLowerCase() === 'windows' ? 'windows' as const : 'sql' as const,
  sqlServer: process.env.SQL_SERVER ?? '',
  sqlOdbcDriver: process.env.SQL_ODBC_DRIVER ?? 'ODBC Driver 18 for SQL Server',
  sqlPort: numberFromEnv(process.env.SQL_PORT, 1433),
  sqlDatabase: process.env.SQL_DATABASE ?? '',
  sqlUser: process.env.SQL_USER ?? '',
  sqlPassword: process.env.SQL_PASSWORD ?? '',
  sqlEncrypt: process.env.SQL_ENCRYPT !== 'false',
  sqlTrustServerCertificate: process.env.SQL_TRUST_SERVER_CERTIFICATE === 'true',
  authSecret: process.env.AUTH_SECRET ?? '',
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: numberFromEnv(process.env.SMTP_PORT, 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpAuth: process.env.SMTP_AUTH === 'true' ||
    (process.env.SMTP_AUTH !== 'false' && Boolean(process.env.SMTP_USER && smtpPassword)),
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPassword,
  smtpFrom: process.env.SMTP_FROM ?? ''
};

export const smtpConfigured = Boolean(
  env.smtpHost && env.smtpFrom && (!env.smtpAuth || (env.smtpUser && env.smtpPassword))
);
