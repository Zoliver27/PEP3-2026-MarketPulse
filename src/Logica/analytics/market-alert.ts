export type MarketMovement = 'up' | 'down' | null;

/** Devuelve una alerta solo cuando el cambio absoluto alcanza el umbral configurado. */
export function evaluateMarketMovement(change24h: number, thresholdPct: number): MarketMovement {
  if (!Number.isFinite(change24h) || !Number.isFinite(thresholdPct) || thresholdPct < 0.5 || thresholdPct > 50) {
    return null;
  }
  if (change24h >= thresholdPct) return 'up';
  if (change24h <= -thresholdPct) return 'down';
  return null;
}
