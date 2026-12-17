import { useState, type FormEvent } from 'react';
import { Activity, LockKeyhole, Mail } from 'lucide-react';

type Props = { onAuthenticated: (email: string) => void };

export default function AuthScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const payload = await response.json().catch(() => ({})) as { error?: string; user?: { email: string } };
      if (!response.ok || !payload.user) throw new Error(payload.error ?? 'No se pudo completar la solicitud.');
      onAuthenticated(payload.user.email);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo conectar con el servidor.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-brand"><span className="auth-mark"><Activity size={21}/></span><span>market<strong>pulse</strong></span></div>
      <div className="auth-heading"><div className="eyebrow">MARKET INTELLIGENCE</div><h1>{mode === 'login' ? 'Bienvenido' : 'Crea tu cuenta'}</h1><p>{mode === 'login' ? 'Inicia sesión para consultar los mercados.' : 'Regístrate con tu correo para continuar.'}</p></div>
      <div className="auth-tabs" role="tablist" aria-label="Acceso"><button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); }}>Iniciar sesión</button><button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setError(''); }}>Registrarse</button></div>
      <form className="auth-form" onSubmit={(event) => void submit(event)}>
        <label>Correo electrónico<span className="auth-input"><Mail size={16}/><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.com"/></span></label>
        <label>Contraseña<span className="auth-input"><LockKeyhole size={16}/><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 8 caracteres"/></span></label>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Un momento…' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</button>
      </form>
      <p className="auth-note">Tu contraseña se guarda protegida en la base de datos del proyecto.</p>
    </section>
    <footer className="auth-footer">MARKET PULSE · DATOS PARA FINES ACADÉMICOS</footer>
  </main>;
}
