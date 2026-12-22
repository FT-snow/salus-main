import type { Metadata, Viewport } from 'next';
import { Anek_Latin } from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/react';
import { LanguageProvider } from '@/components/LanguageProvider';

const anek = Anek_Latin({
  variable: '--font-anek',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Salus: see a doctor on a weak signal',
    template: '%s | Salus',
  },
  description:
    'Talk to a doctor by video, and carry on by voice or text when the connection gets weaker.',
};

export const viewport: Viewport = {
  themeColor: '#6f172e',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={anek.variable}>
        <LanguageProvider>{children}</LanguageProvider>
        <Analytics basePath="/monitor" />
      </body>
    </html>
  );
}
