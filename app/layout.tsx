import type { Metadata } from 'next';
import './globals.css';
import { DataProvider } from '@/components/DataProvider';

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
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen bg-[#0f0f10] text-[#eaeaea] antialiased">
        <DataProvider>{children}</DataProvider>
      </body>
    </html>
  );
}
