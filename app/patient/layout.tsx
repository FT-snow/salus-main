import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ConvexClientProvider } from '@/app/ConvexClientProvider';

export const metadata: Metadata = { title: 'Start a visit' };

export default function PatientLayout({ children }: { children: ReactNode }) {
  return <ConvexClientProvider>{children}</ConvexClientProvider>;
}
