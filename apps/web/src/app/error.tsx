'use client';

import Link from 'next/link';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page page-editorial">
      <div className="status-center-card">
        <p className="eyebrow">Conexión interrumpida</p>
        <h1>Algo no cargó correctamente</h1>
        <p className="page-subtitle" style={{ marginTop: 0 }}>
          Puede deberse a un corte momentáneo de red. Intenta recargar o volver al catálogo
          principal.
        </p>
        <div className="status-center-actions">
          <button type="button" className="btn btn-obsidian" onClick={() => reset()}>
            Reintentar
          </button>
          <Link href="/" className="btn btn-secondary">
            Volver al catálogo
          </Link>
        </div>
      </div>
    </main>
  );
}
