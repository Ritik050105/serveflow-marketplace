import type { Metadata } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { CookieConsentBanner } from '@/components/CookieConsentBanner';
import { CursorMotion } from '@/components/CursorMotion';
import { RouteProgressBar } from '@/components/RouteProgressBar';
import { SoundEffectsListener } from '@/components/SoundController';
import { StartupSplash } from '@/components/StartupSplash';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-editorial',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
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
      suppressHydrationWarning
      className={`${plusJakarta.variable} ₹${fraunces.variable} ₹${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased font-sans selection:bg-[#CDB8CB] selection:text-[#2A1228]">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('mender_theme_mode');if(t==='midnight'||t==='blueprint'||t==='alabaster'){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
          }}
        />
        <RouteProgressBar />
        <SoundEffectsListener />
        <StartupSplash />
        {children}
        <CursorMotion />
        <CookieConsentBanner />
      </body>
    </html>
  );
}
