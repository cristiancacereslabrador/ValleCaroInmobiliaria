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

export default function ValuationPage() {
  return (
    <main className="page page-editorial">
      <div className="editorial-split-page">
        <aside className="editorial-aside-card">
          <p className="eyebrow">Valoración en USD · Táchira</p>
          <h1>
            Conoce el <em>valor real</em> de tu propiedad hoy
          </h1>
          <p>
            No usamos algoritmos genéricos ni estimaciones automáticas desconectadas del mercado
            local. Visitamos tu inmueble y analizamos cierres recientes en tu urbanización.
          </p>

          <ol className="process-steps-list">
            <li>
              <span className="process-step-badge">01</span>
              <div>
                <strong>Datos básicos del inmueble</strong>
                <span>Indícanos tipo, sector, metros y tu canal de contacto preferido.</span>
              </div>
            </li>
            <li>
              <span className="process-step-badge">02</span>
              <div>
                <strong>Inspección y comparables</strong>
                <span>Evaluamos ubicación, estado, planta eléctrica, agua y demanda actual.</span>
              </div>
            </li>
            <li>
              <span className="process-step-badge">03</span>
              <div>
                <strong>Informe orientativo en USD</strong>
                <span>Te entregamos una sugerencia clara y sin compromiso. Tú decides el precio final.</span>
              </div>
            </li>
          </ol>
        </aside>

        <div className="section" style={{ marginBottom: 0 }}>
          <p className="eyebrow">Solicitud sin compromiso</p>
          <h2>Solicitar avalúo inmobiliario</h2>
          <ValuationEstimatorForm />
        </div>
      </div>
    </main>
  );
}
