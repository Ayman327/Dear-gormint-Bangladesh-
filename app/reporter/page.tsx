import React, { Suspense } from 'react';
import { CitizenReporterClient } from '@/components/CitizenReporterClient';

export const metadata = {
  title: 'Citizen Reporter – Dear Gormint BD',
  description: 'Anonymous-by-default community road hazard reports across Bangladesh.',
};

export default function ReporterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0f0f10] text-sm text-[#9a9aa2]">
          Loading Citizen Reporter…
        </div>
      }
    >
      <CitizenReporterClient />
    </Suspense>
  );
}
