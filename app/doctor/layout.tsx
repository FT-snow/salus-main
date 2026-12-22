import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ConvexClientProvider } from '@/app/ConvexClientProvider';

export const metadata: Metadata = { title: 'Doctors' };

export default function DoctorLayout({ children }: { children: ReactNode }) {
  return <ConvexClientProvider>{children}</ConvexClientProvider>;
}
