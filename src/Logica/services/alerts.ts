import type { Response } from 'express';
import nodemailer, { type Transporter } from 'nodemailer';
import { fetchCryptoMarket } from '../../Datos/providers/binance.provider';
import { getDatabase } from './database';
import { evaluateMarketMovement } from '../analytics/market-alert';
import { env, smtpConfigured } from '../config/env';

export interface MarketAlert {
  symbol: string;
  name: string;
  direction: 'up' | 'down';
  change24h: number;
  price: number;
  thresholdPct: number;
  createdAt: string;
}

type AlertListener = (alert: MarketAlert) => void;
const listeners = new Map<number, Set<AlertListener>>();
const lastSent = new Map<string, number>();
let monitor: NodeJS.Timeout | undefined;
let checking = false;
let mailTransport: Transporter | undefined;

function getMailTransport(): Transporter {
  if (!smtpConfigured) throw new Error('El correo SMTP no está configurado en .env.');
  if (!mailTransport) {
    mailTransport = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      // Gmail on port 587 uses STARTTLS rather than an implicit TLS connection.
      ...(env.smtpPort === 587 && !env.smtpSecure ? { requireTLS: true } : {}),
      ...(env.smtpAuth ? { auth: { user: env.smtpUser, pass: env.smtpPassword } } : {})
    });
  }
  return mailTransport;
}

export async function sendMarketAlertEmail(to: string, alert: MarketAlert, test = false) {
  const subject = test
    ? 'Market Pulse · prueba de correo'
    : `Market Pulse · ${alert.symbol} ${alert.direction === 'up' ? 'subió' : 'bajó'} ${Math.abs(alert.change24h).toFixed(2)}%`;
  const text = test
    ? 'Este es un correo de prueba de Market Pulse. La configuración de envío funciona correctamente.'
    : [
        `Market Pulse detectó un movimiento en ${alert.name} (${alert.symbol}).`,
        `Cambio en 24 horas: ${alert.change24h >= 0 ? '+' : ''}${alert.change24h.toFixed(2)}%.`,
        `Precio observado: $${alert.price.toLocaleString('en-US', { maximumFractionDigits: 8 })} USD.`,
        `Umbral configurado: ${alert.thresholdPct}%.`,
        '',
        'Aviso informativo; no es una recomendación de compra o venta.'
      ].join('\\n');
  await getMailTransport().sendMail({ from: env.smtpFrom, to, subject, text });
}

export function subscribeAlerts(userId: number, listener: AlertListener) {
  const userListeners = listeners.get(userId) ?? new Set<AlertListener>();
  userListeners.add(listener);
  listeners.set(userId, userListeners);
  return () => {
    userListeners.delete(listener);
    if (userListeners.size === 0) listeners.delete(userId);
  };
}

export function attachAlertStream(userId: number, response: Response) {
  response.setHeader('Content-Type', 'text/event-stream');
  response.setHeader('Cache-Control', 'no-cache, no-transform');
  response.setHeader('Connection', 'keep-alive');
  response.flushHeaders?.();
  response.write('event: ready\\ndata: {"connected":true}\\n\\n');
  const unsubscribe = subscribeAlerts(userId, (alert) => {
    response.write(`event: market-alert\\ndata: ${JSON.stringify(alert)}\\n\\n`);
  });
  const heartbeat = setInterval(() => response.write(': heartbeat\\n\\n'), 25_000);
  return () => {
    clearInterval(heartbeat);
    unsubscribe();
    response.end();
  };
}

async function checkMarketAlerts() {
  if (checking) return;
  checking = true;
  try {
    const [assets, db] = await Promise.all([fetchCryptoMarket(), getDatabase()]);
    const preferences = await db.request().query<{
      userId: number; email: string; thresholdPct: number; cooldownMinutes: number;
    }>('SELECT p.UserId AS userId, u.Email AS email, p.CryptoThresholdPct AS thresholdPct, p.CooldownMinutes AS cooldownMinutes FROM dbo.AlertPreferences AS p INNER JOIN dbo.Users AS u ON u.Id = p.UserId WHERE p.Enabled = 1');
    const now = Date.now();
    for (const preference of preferences.recordset) {
      for (const asset of assets) {
        const direction = evaluateMarketMovement(asset.change24h, preference.thresholdPct);
        if (!direction) continue;
        const key = `${preference.userId}:${asset.symbol}:${direction}`;
        const previous = lastSent.get(key) ?? 0;
        if (now - previous < preference.cooldownMinutes * 60_000) continue;
        lastSent.set(key, now);
        const alert: MarketAlert = {
          symbol: asset.symbol,
          name: asset.name,
          direction,
          change24h: asset.change24h,
          price: asset.price,
          thresholdPct: preference.thresholdPct,
          createdAt: new Date(now).toISOString()
        };
        for (const listener of listeners.get(preference.userId) ?? []) listener(alert);
        if (smtpConfigured) {
          void sendMarketAlertEmail(preference.email, alert).catch((error: unknown) => {
            console.error(`No se pudo enviar alerta por correo a ${preference.email}:`, error instanceof Error ? error.message : error);
          });
        }
      }
    }
  } catch (error) {
    console.error('No se pudo comprobar las alertas del mercado:', error instanceof Error ? error.message : error);
  } finally {
    checking = false;
  }
}

export function startAlertMonitor() {
  if (monitor) return;
  void checkMarketAlerts();
  monitor = setInterval(() => void checkMarketAlerts(), 60_000);
}

export function stopAlertMonitor() {
  if (monitor) clearInterval(monitor);
  monitor = undefined;
}
