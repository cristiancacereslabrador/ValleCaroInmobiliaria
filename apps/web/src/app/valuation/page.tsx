import type { Metadata } from 'next';
import { ValuationEstimatorForm } from '../../components/ValuationEstimatorForm';
import { getServerBrokerSettings } from '../../lib/api/server';
import { buildPageMetadata } from '../../lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerBrokerSettings();
  return buildPageMetadata({
    title: 'Avalúo Inmobiliario en San Cristóbal, Táchira | Cuánto Vale mi Propiedad',
    description:
      'Conoce el valor real en USD de tu casa, quinta, apartamento o local en San Cristóbal, Táchira y Venezuela. Solicita una visita y un informe orientativo sin compromiso.',
    path: '/valuation',
    settings,
  });
}

/**
 * Solicitud pública de tasación: el visitante deja datos y contacto.
 * El precio no se calcula ni se muestra aquí; lo sugiere el asesor tras
 * conocer la propiedad y entregar un informe.
 */
export default function ValuationPage() {
  return (
    <main className="page">
      <div className="page-header">
        <h1>Avalúo inmobiliario en San Cristóbal, Táchira</h1>
      </div>
      <p className="page-subtitle">
        Deja el tipo de inmueble y tu contacto. Un asesor visitará la propiedad, analizará el
        mercado real en USD y te entregará un informe con sugerencia de valor. El precio de venta
        siempre lo decides tú.
      </p>
      <div className="section">
        <ValuationEstimatorForm />
      </div>
    </main>
  );
}
