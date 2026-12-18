import type { Metadata } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { CookieConsentBanner } from '@/components/CookieConsentBanner';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-editorial',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Mender — Trusted Home Services & Operations',
  description:
    'Book vetted cleaning, plumbing, electrical, AC repair, and carpentry pros on Mender.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased font-sans selection:bg-[#CDB8CB] selection:text-[#2A1228]">
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
