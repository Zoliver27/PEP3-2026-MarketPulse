import { Router } from 'express';
import { getDatabase, sql } from '../services/database';
import { attachAlertStream, sendMarketAlertEmail } from '../services/alerts';
import { smtpConfigured } from '../config/env';

export const alertsRouter = Router();
const lastTestEmailAt = new Map<number, number>();

alertsRouter.get('/preferences', async (_req, res) => {
  try {
    const db = await getDatabase();
    const result = await db.request().input('userId', sql.Int, res.locals.userId)
      .query<{ enabled: boolean; thresholdPct: number; cooldownMinutes: number }>(
        'SELECT Enabled AS enabled, CryptoThresholdPct AS thresholdPct, CooldownMinutes AS cooldownMinutes FROM dbo.AlertPreferences WHERE UserId = @userId'
      );
    const preference = result.recordset[0] ?? { enabled: false, thresholdPct: 5, cooldownMinutes: 60 };
    return res.json({ data: preference });
  } catch {
    return res.status(503).json({ error: 'No se pudieron consultar las preferencias de alertas. Revisa SQL Server.' });
  }
});

alertsRouter.put('/preferences', async (req, res) => {
  const enabled = req.body?.enabled;
  const thresholdPct = Number(req.body?.thresholdPct);
  const cooldownMinutes = Number(req.body?.cooldownMinutes);
  if (typeof enabled !== 'boolean' || !Number.isFinite(thresholdPct) || thresholdPct < 0.5 || thresholdPct > 50 ||
      !Number.isInteger(cooldownMinutes) || cooldownMinutes < 5 || cooldownMinutes > 1440) {
    return res.status(400).json({ error: 'Configuración inválida. El umbral debe estar entre 0.5% y 50%, y la pausa entre 5 y 1440 minutos.' });
  }
  try {
    const db = await getDatabase();
    await db.request()
      .input('userId', sql.Int, res.locals.userId)
      .input('enabled', sql.Bit, enabled)
      .input('thresholdPct', sql.Decimal(9, 4), thresholdPct)
      .input('cooldownMinutes', sql.Int, cooldownMinutes)
      .query(`
        MERGE dbo.AlertPreferences AS target
        USING (SELECT @userId AS UserId) AS source ON target.UserId = source.UserId
        WHEN MATCHED THEN UPDATE SET Enabled = @enabled, CryptoThresholdPct = @thresholdPct, CooldownMinutes = @cooldownMinutes, UpdatedAt = SYSUTCDATETIME()
        WHEN NOT MATCHED THEN INSERT (UserId, Enabled, CryptoThresholdPct, CooldownMinutes)
          VALUES (@userId, @enabled, @thresholdPct, @cooldownMinutes);
      `);
    return res.json({ data: { enabled, thresholdPct, cooldownMinutes } });
  } catch {
    return res.status(503).json({ error: 'No se pudieron guardar las preferencias. Comprueba que ejecutaste database/sqlserver.sql.' });
  }
});

alertsRouter.post('/test-email', async (_req, res) => {
  if (!smtpConfigured) {
    return res.status(503).json({ error: 'Configura SMTP_HOST y SMTP_FROM en .env. Si SMTP_AUTH=true, también necesitas SMTP_USER y SMTP_PASS (o SMTP_PASSWORD).' });
  }
  const userId = res.locals.userId as number;
  const now = Date.now();
  if (now - (lastTestEmailAt.get(userId) ?? 0) < 60_000) {
    return res.status(429).json({ error: 'Espera un minuto antes de enviar otro correo de prueba.' });
  }
  try {
    const db = await getDatabase();
    const result = await db.request().input('userId', sql.Int, userId)
      .query<{ email: string }>('SELECT Email AS email FROM dbo.Users WHERE Id = @userId');
    const email = result.recordset[0]?.email;
    if (!email) return res.status(404).json({ error: 'No se encontró el correo de tu cuenta.' });
    await sendMarketAlertEmail(email, {
      symbol: 'BTCUSDT', name: 'Bitcoin', direction: 'up', change24h: 0,
      price: 0, thresholdPct: 0, createdAt: new Date().toISOString()
    }, true);
    lastTestEmailAt.set(userId, now);
    return res.json({ message: `Correo de prueba enviado a ${email}.` });
  } catch (error) {
    console.error('No se pudo enviar el correo de prueba:', error instanceof Error ? error.message : error);
    return res.status(502).json({ error: 'No se pudo enviar el correo de prueba. Revisa SMTP y que el remitente esté verificado.' });
  }
});

alertsRouter.get('/stream', (req, res) => {
  const close = attachAlertStream(res.locals.userId as number, res);
  res.on('close', close);
});
