import type { Metadata } from 'next';
import { CaptureLeadForm } from '../../components/CaptureLeadForm';
import { getServerBrokerSettings } from '../../lib/api/server';
import { buildPageMetadata } from '../../lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerBrokerSettings();
  return buildPageMetadata({
    title: 'Vende o Alquila tu Propiedad en San Cristóbal, Táchira y Venezuela',
    description:
      'Publica tu quinta, apartamento, townhouse, casa o local en San Cristóbal y Táchira con fotos y videos reales, orientación de precio en USD y compradores verificados.',
    path: '/captacion',
    settings,
  });
}

export default function CapturePage() {
  return (
    <main className="page page-editorial">
      <p className="eyebrow">Propietarios · Venta y Alquiler en Venezuela</p>
      <h1>Vende o alquila tu propiedad en San Cristóbal y Táchira</h1>
      <p className="page-subtitle">
        Deja los datos de tu inmueble y la asesora te contacta para coordinar visita, fotografía y
        video real, orientación de precio en USD y publicación en el portal y redes sociales.
      </p>
      <div className="section">
        <CaptureLeadForm />
      </div>
    </main>
  );
}
