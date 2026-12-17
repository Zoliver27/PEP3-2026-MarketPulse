import { useEffect, useState, type CSSProperties } from 'react';

type Preferences = { enabled: boolean; thresholdPct: number; cooldownMinutes: number };
const defaults: Preferences = { enabled: false, thresholdPct: 5, cooldownMinutes: 60 };

export default function AlertsSettings() {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/alerts/preferences', { credentials: 'include' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({})) as { data?: Preferences; error?: string };
        if (!response.ok) throw new Error(payload.error ?? 'No se pudieron cargar las alertas.');
        if (active && payload.data) setPreferences(payload.data);
      })
      .catch((error: unknown) => {
        if (active) setMessage(error instanceof Error ? error.message : 'No se pudieron cargar las alertas.');
      });
    return () => { active = false; };
  }, [open]);

  async function save() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/alerts/preferences', {
        method: 'PUT', credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(preferences)
      });
      const payload = await response.json().catch(() => ({})) as { data?: Preferences; error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'No se pudieron guardar las preferencias.');
      if (payload.data) setPreferences(payload.data);
      setMessage('Preferencias guardadas correctamente.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudieron guardar las preferencias.');
    } finally { setBusy(false); }
  }

  async function sendTest() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/alerts/test-email', {
        method: 'POST', credentials: 'include', headers: { accept: 'application/json' }
      });
      const payload = await response.json().catch(() => ({})) as { message?: string; error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'No se pudo enviar el correo.');
      setMessage(payload.message ?? 'Correo de prueba enviado.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo enviar el correo.');
    } finally { setBusy(false); }
  }

  const panelStyle: CSSProperties = {
    position: 'absolute', top: 'calc(100% + 12px)', right: 0, zIndex: 50,
    width: 310, padding: 18, borderRadius: 12, border: '1px solid #30303a',
    background: '#17171e', color: '#f4f4f5', boxShadow: '0 16px 40px #0008'
  };
  const fieldStyle: CSSProperties = {
    width: '100%', marginTop: 6, padding: '9px 10px', borderRadius: 7,
    border: '1px solid #383844', background: '#101016', color: '#f4f4f5'
  };

  return <div style={{ position: 'relative' }}>
    <button type="button" className="button button-outline" onClick={() => { setOpen((value) => !value); setMessage(''); }} aria-expanded={open}>
      Alertas
    </button>
    {open && <section style={panelStyle} aria-label="Configuración de alertas">
      <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Alertas de criptomonedas</h3>
      <p style={{ margin: '0 0 14px', color: '#a1a1aa', fontSize: 12, lineHeight: 1.5 }}>
        Market Pulse revisa los cambios del mercado periódicamente y te envía un correo cuando una criptomoneda alcanza el porcentaje que configuraste.
      </p>
      <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13, marginBottom: 13 }}>
        <input type="checkbox" checked={preferences.enabled} onChange={(event) => setPreferences({ ...preferences, enabled: event.target.checked })}/>
        Activar alertas por correo
      </label>
      <label style={{ display: 'block', fontSize: 12, color: '#d4d4d8' }}>
        Variación mínima (%)
        <input style={fieldStyle} type="number" min="0.5" max="50" step="0.5" value={preferences.thresholdPct}
          onChange={(event) => setPreferences({ ...preferences, thresholdPct: Number(event.target.value) })}/>
      </label>
      <label style={{ display: 'block', fontSize: 12, color: '#d4d4d8', marginTop: 10 }}>
        Pausa entre alertas (minutos)
        <input style={fieldStyle} type="number" min="5" max="1440" step="5" value={preferences.cooldownMinutes}
          onChange={(event) => setPreferences({ ...preferences, cooldownMinutes: Number(event.target.value) })}/>
      </label>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button type="button" className="button button-primary" disabled={busy} onClick={() => void save()}>Guardar</button>
        <button type="button" className="button button-outline" disabled={busy} onClick={() => void sendTest()}>Probar correo</button>
      </div>
      {message && <p role="status" style={{ fontSize: 12, lineHeight: 1.45, margin: '12px 0 0', color: message.includes('correctamente') || message.includes('enviado') ? '#86efac' : '#fca5a5' }}>{message}</p>}
      <p style={{ fontSize: 11, color: '#71717a', lineHeight: 1.45, margin: '12px 0 0' }}>
        Recibirás avisos según el porcentaje mínimo y el tiempo de pausa que hayas elegido. Los cambios pueden variar mientras el mercado sigue activo.
      </p>
    </section>}
  </div>;
}
