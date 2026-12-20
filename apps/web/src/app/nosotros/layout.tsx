import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getServerBrokerSettings } from '../../lib/api/server';
import { buildPageMetadata } from '../../lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerBrokerSettings();
  const advisor = settings?.advisorName?.trim();
  const about = settings?.aboutText?.trim();
  const description =
    about ||
    (advisor
      ? `Conoce a ${advisor} y nuestro equipo de asesoría inmobiliaria en San Cristóbal, Táchira. Referencias reales y acompañamiento cercano.`
      : 'Conoce nuestra asesoría inmobiliaria en San Cristóbal, Táchira. Referencias reales de clientes y acompañamiento de principio a fin.');

  return buildPageMetadata({
    title: 'Nosotros',
    description,
    path: '/nosotros',
    settings,
  });
}

export default function NosotrosLayout({ children }: { children: ReactNode }) {
  return children;
}
