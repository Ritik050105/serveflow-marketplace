import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'ServeFlow Operations — Marketplace Console',
  description: 'Operations console for ServeFlow home services marketplace.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased font-sans selection:bg-[#D5E7F2] selection:text-[#123752]">
        {children}
      </body>
    </html>
  );
}
