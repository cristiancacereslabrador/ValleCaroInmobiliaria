import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page page-editorial">
      <div className="status-center-card">
        <p className="eyebrow">404 · Página no encontrada</p>
        <h1>Esta ruta no existe o fue retirada</h1>
        <p className="page-subtitle" style={{ marginTop: 0 }}>
          Explora las propiedades activas en San Cristóbal y Táchira o escríbenos si buscabas un
          inmueble en particular.
        </p>
        <div className="status-center-actions">
          <Link href="/" className="btn btn-obsidian">
            Ver catálogo
          </Link>
          <Link href="/inmuebles/quintas-en-venta-san-cristobal" className="btn btn-secondary">
            Quintas
          </Link>
          <Link href="/inmuebles/apartamentos-en-venta-san-cristobal" className="btn btn-secondary">
            Apartamentos
          </Link>
          <Link href="/contacto" className="btn btn-secondary">
            Contacto
          </Link>
        </div>
      </div>
    </main>
  );
}
