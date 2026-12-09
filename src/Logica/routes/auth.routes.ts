import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router, type Response } from 'express';
import { authenticate } from '../middleware/authenticate';
import { getDatabase, sql } from '../services/database';
import { createSessionToken, SESSION_DURATION, sessionCookie } from '../services/auth-token';

const scrypt = promisify(scryptCallback);
export const authRouter = Router();
const authLimit = new Map<string, { count: number; resetAt: number }>();

authRouter.use((req, res, next) => {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const entry = authLimit.get(key);
  if (!entry || entry.resetAt <= now) authLimit.set(key, { count: 1, resetAt: now + 15 * 60_000 });
  else if (entry.count >= 10) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos y vuelve a probar.' });
  else entry.count += 1;
  next();
});

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64) as Buffer;
  return `scrypt:${salt.toString('base64')}:${hash.toString('base64')}`;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltText, hashText] = stored.split(':');
  if (algorithm !== 'scrypt' || !saltText || !hashText) return false;
  const expected = Buffer.from(hashText, 'base64');
  const actual = await scrypt(password, Buffer.from(saltText, 'base64'), expected.length) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function setLoginCookie(res: Response, userId: number) {
  res.setHeader('Set-Cookie', sessionCookie(createSessionToken(userId), SESSION_DURATION));
}

authRouter.post('/register', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Escribe un correo válido.' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 128 caracteres.' });
  try {
    const db = await getDatabase();
    const passwordHash = await hashPassword(password);
    const result = await db.request().input('email', sql.NVarChar(254), email).input('passwordHash', sql.VarChar(160), passwordHash)
      .query<{ id: number }>('INSERT INTO dbo.Users (Email, PasswordHash) OUTPUT INSERTED.Id AS id VALUES (@email, @passwordHash)');
    const userId = result.recordset[0]?.id;
    if (!userId) throw new Error('No se pudo crear el usuario.');
    setLoginCookie(res, userId);
    return res.status(201).json({ user: { id: userId, email } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'number' in error && ((error as { number: number }).number === 2601 || (error as { number: number }).number === 2627)) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
    }
    return res.status(503).json({ error: 'No se pudo completar el registro. Revisa la conexión con SQL Server.' });
  }
});

authRouter.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password || email.length > 254 || password.length > 128) return res.status(400).json({ error: 'Correo o contraseña inválidos.' });
  try {
    const db = await getDatabase();
    const result = await db.request().input('email', sql.NVarChar(254), email)
      .query<{ id: number; email: string; passwordHash: string }>('SELECT Id AS id, Email AS email, PasswordHash AS passwordHash FROM dbo.Users WHERE Email = @email');
    const user = result.recordset[0];
    if (!user || !(await passwordMatches(password, user.passwordHash))) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    setLoginCookie(res, user.id);
    return res.json({ user: { id: user.id, email: user.email } });
  } catch {
    return res.status(503).json({ error: 'No se pudo iniciar sesión. Revisa la conexión con SQL Server.' });
  }
});

authRouter.get('/me', authenticate, async (req, res) => {
  try {
    const db = await getDatabase();
    const result = await db.request().input('id', sql.Int, res.locals.userId)
      .query<{ id: number; email: string }>('SELECT Id AS id, Email AS email FROM dbo.Users WHERE Id = @id');
    const user = result.recordset[0];
    if (!user) return res.status(401).json({ error: 'La sesión ya no es válida.' });
    return res.json({ user });
  } catch {
    return res.status(503).json({ error: 'No se pudo validar la sesión. Revisa la conexión con SQL Server.' });
  }
});

authRouter.post('/logout', (_req, res) => {
  res.setHeader('Set-Cookie', sessionCookie('', 0));
  res.status(204).end();
});
