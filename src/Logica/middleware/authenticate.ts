import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE, verifySessionToken } from '../services/auth-token';

function cookieValue(header: string | undefined, name: string): string | undefined {
  return header?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const userId = verifySessionToken(cookieValue(req.headers.cookie, AUTH_COOKIE) ?? '');
  if (!userId) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  res.locals.userId = userId;
  next();
}
