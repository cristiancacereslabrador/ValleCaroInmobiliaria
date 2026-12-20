export default function GlobalLoading() {
  return (
    <main className="page" aria-busy="true" aria-label="Cargando contenido">
      <div
        className="skeleton"
        style={{ height: '2.4rem', width: '42%', marginBottom: '0.85rem' }}
      />
      <div
        className="skeleton"
        style={{ height: '1.1rem', width: '64%', marginBottom: '2rem' }}
      />
      <div className="property-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton-card">
            <div className="skeleton skeleton-card-media" />
            <div className="skeleton-card-body">
              <div className="skeleton" style={{ height: '1.5rem', width: '46%' }} />
              <div className="skeleton" style={{ height: '1.1rem', width: '82%' }} />
              <div className="skeleton" style={{ height: '0.9rem', width: '60%' }} />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
