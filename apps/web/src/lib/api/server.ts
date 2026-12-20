import { cache } from 'react';
import { getApiBaseUrl } from '../config';
import type { BrokerSettings, Property } from './types';
import type { SavedPropertyListPublicView } from './savedPropertyLists';

const SERVER_FETCH_TIMEOUT_MS = 2500;

async function serverGetJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const getServerBrokerSettings = cache(async (): Promise<BrokerSettings | null> => {
  return serverGetJson<BrokerSettings>('/broker-settings');
});

export const getServerProperty = cache(async (id: string): Promise<Property | null> => {
  if (!id) return null;
  return serverGetJson<Property>(`/properties/${encodeURIComponent(id)}`);
});

export const getServerPropertyByShortId = cache(
  async (shortId: string): Promise<Property | null> => {
    if (!shortId) return null;
    return serverGetJson<Property>(`/properties/by-short-id/${encodeURIComponent(shortId)}`);
  },
);

export const getServerPublishedProperties = cache(async (): Promise<Property[]> => {
  const data = await serverGetJson<Property[]>('/properties');
  return Array.isArray(data) ? data : [];
});

export const getServerSharedPropertyList = cache(
  async (shareToken: string): Promise<SavedPropertyListPublicView | null> => {
    if (!shareToken) return null;
    return serverGetJson<SavedPropertyListPublicView>(
      `/saved-property-lists/shared/${encodeURIComponent(shareToken)}`,
    );
  },
);
