import type { MetadataRoute } from 'next';
import { getServerPublishedProperties } from '../lib/api/server';
import { getSiteUrl } from '../lib/config';
import { buildPropertyPath } from '../lib/propertyUrl';
import { SEO_LANDINGS } from '../lib/seoLandings';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/captacion`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/valuation`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${siteUrl}/nosotros`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/contacto`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
  ];

  const landingRoutes: MetadataRoute.Sitemap = SEO_LANDINGS.map((landing) => ({
    url: `${siteUrl}/inmuebles/${landing.slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const properties = await getServerPublishedProperties();
  const propertyRoutes: MetadataRoute.Sitemap = properties.map((property) => ({
    url: `${siteUrl}${buildPropertyPath(property)}`,
    lastModified: property.updatedAt ? new Date(property.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  return [...staticRoutes, ...landingRoutes, ...propertyRoutes];
}
