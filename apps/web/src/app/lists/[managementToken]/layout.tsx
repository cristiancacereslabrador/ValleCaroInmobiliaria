import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Mis listas guardadas',
  robots: { index: false, follow: false },
};

export default function ManageSavedListLayout({ children }: { children: ReactNode }) {
  return children;
}
