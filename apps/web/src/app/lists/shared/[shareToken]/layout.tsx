import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getServerBrokerSettings, getServerSharedPropertyList } from '../../../../lib/api/server';
import { buildPageMetadata } from '../../../../lib/seo';

export async function generateMetadata({
  params,
}: {
  params: { shareToken: string };
}): Promise<Metadata> {
  const [list, settings] = await Promise.all([
    getServerSharedPropertyList(params.shareToken),
    getServerBrokerSettings(),
  ]);

  if (!list) {
    return buildPageMetadata({
      title: 'Lista de propiedades compartida',
      description: 'Selección compartida de propiedades en San Cristóbal, Táchira.',
      path: `/lists/shared/${params.shareToken}`,
      settings,
      noIndex: true,
    });
  }

  const count = list.properties.length;
  const coverUrl = list.properties.find((item) => item.coverPhotoUrl)?.coverPhotoUrl ?? null;

  return buildPageMetadata({
    title: list.name,
    description: `Selección compartida con ${count} ${
      count === 1 ? 'propiedad' : 'propiedades'
    } en San Cristóbal, Táchira.`,
    path: `/lists/shared/${params.shareToken}`,
    settings,
    imageUrl: coverUrl,
    imageAlt: `${list.name} — Selección de propiedades`,
    noIndex: true,
  });
}

export default function SharedListLayout({ children }: { children: ReactNode }) {
  return children;
}
