import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ConvexClientProvider } from '@/app/ConvexClientProvider';

export const metadata: Metadata = { title: 'Your visit' };

export default function SessionLayout({ children }: { children: ReactNode }) {
  return <ConvexClientProvider>{children}</ConvexClientProvider>;
}
