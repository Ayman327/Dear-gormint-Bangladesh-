import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { DataProvider } from '@/components/DataProvider';

const displayFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const bodyFont = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-body',
  display: 'swap',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Dear Gormint BD – Live Bangladesh Pothole Map & Bump Bill',
  description:
    "Bangladesh's live crowd-sourced pothole map, bump bill calculator, road authority complaint drafter, and citizen reporter.",
  openGraph: {
    title: 'Dear Gormint BD – Live Bangladesh Pothole Map & Bump Bill',
    description:
      "Bangladesh's live crowd-sourced pothole map, bump bill calculator, road authority complaint drafter, and citizen reporter.",
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dear Gormint BD – Live Bangladesh Pothole Map & Bump Bill',
    description:
      "Bangladesh's live crowd-sourced pothole map, bump bill calculator, road authority complaint drafter, and citizen reporter.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#0f0f10] text-[#eaeaea] antialiased">
        <DataProvider>{children}</DataProvider>
      </body>
    </html>
  );
}
