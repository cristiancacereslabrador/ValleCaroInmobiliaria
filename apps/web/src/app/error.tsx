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
      <p className="eyebrow">Conexión interrumpida</p>
      <h1>Algo no cargó correctamente</h1>
      <p className="page-subtitle">
        Puede deberse a un corte momentáneo de red. Intenta recargar o volver al catálogo principal.
      </p>
      <div className="seo-landing-actions">
        <button type="button" className="btn" onClick={() => reset()}>
          Reintentar
        </button>
        <Link href="/" className="btn btn-secondary">
          Volver al catálogo
        </Link>
      </div>
    </main>
  );
}
