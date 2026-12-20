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
      <div className="editorial-split-page">
        <aside className="editorial-aside-card">
          <p className="eyebrow">Propietarios · Venta y Alquiler</p>
          <h1>
            Vende o alquila tu propiedad con <em>acompañamiento real</em>
          </h1>
          <p>
            Presentamos tu inmueble al nivel que merece en San Cristóbal, Táchira y Venezuela:
            producción audiovisual cuidada, orientación de mercado en USD y filtro previo de
            interesados.
          </p>

          <ol className="process-steps-list">
            <li>
              <span className="process-step-badge">01</span>
              <div>
                <strong>Visita y diagnóstico</strong>
                <span>Conocemos el inmueble y revisamos comparables reales en tu zona.</span>
              </div>
            </li>
            <li>
              <span className="process-step-badge">02</span>
              <div>
                <strong>Fotos, video y difusión</strong>
                <span>Publicación en el portal, Estados de WhatsApp e Instagram con fichas profesionales.</span>
              </div>
            </li>
            <li>
              <span className="process-step-badge">03</span>
              <div>
                <strong>Negociación y cierre</strong>
                <span>Coordinamos visitas con clientes verificados. El precio siempre lo decides tú.</span>
              </div>
            </li>
          </ol>
        </aside>

        <div className="section" style={{ marginBottom: 0 }}>
          <p className="eyebrow">Paso 1</p>
          <h2>Cuéntanos sobre tu inmueble</h2>
          <p className="spinner-text" style={{ marginTop: 0, marginBottom: '1rem' }}>
            Te respondemos directamente para coordinar la visita sin compromiso.
          </p>
          <CaptureLeadForm />
        </div>
      </div>
    </main>
  );
}
