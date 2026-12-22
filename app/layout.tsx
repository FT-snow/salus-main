import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/react';
import { ConvexClientProvider } from './ConvexClientProvider';
import { LanguageProvider } from '@/components/LanguageProvider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Salus | Low-Bandwidth Telemedicine',
  description:
    'Clinical consultations that remain reliable in high-latency, low-bandwidth environments.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ConvexClientProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ConvexClientProvider>
        <Analytics basePath="/monitor" />
      </body>
    </html>
  );
}
