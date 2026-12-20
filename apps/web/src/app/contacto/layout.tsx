import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getServerBrokerSettings } from '../../lib/api/server';
import { buildPageMetadata } from '../../lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getServerBrokerSettings();
  const coverage = settings?.coverageText?.trim() || 'San Cristóbal, Táchira, Venezuela';
  return buildPageMetadata({
    title: 'Contacto y agenda de visitas',
    description: `Agenda una visita o escríbenos por WhatsApp. Asesoría inmobiliaria en ${coverage}.`,
    path: '/contacto',
    settings,
  });
}

export default function ContactoLayout({ children }: { children: ReactNode }) {
  return children;
}
