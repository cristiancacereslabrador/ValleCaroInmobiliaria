'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getMe, login } from '../../../lib/api/auth';
import { ApiError } from '../../../lib/api/client';
import { BrandMark } from '../../../components/BrandMark';
import { IconEye } from '../../../components/Icons';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then(() => {
        if (!cancelled) router.replace('/admin');
      })
      .catch(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      router.push('/admin');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (checking) {
    return (
      <main className="page login-shell">
        <div className="login-card">
          <div className="skeleton" style={{ height: '240px' }} />
        </div>
      </main>
    );
  }

  return (
    <main className="page login-shell">
      <div className="login-card">
        <div className="login-brand-wrap">
          <BrandMark />
          <p className="eyebrow" style={{ marginBottom: '0.2rem' }}>
            Acceso privado
          </p>
          <h1>Panel del asesor</h1>
          <p className="spinner-text" style={{ margin: 0 }}>
            Ingresa tus credenciales para gestionar propiedades y solicitudes.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="field">
              <label htmlFor="login-email">Usuario</label>
              <input
                id="login-email"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Contraseña</label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <IconEye size={18} off={showPassword} />
                </button>
              </div>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-obsidian btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Entrando…' : 'Iniciar sesión'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
