import React, { Suspense } from 'react';
import { FullMapClient } from '@/components/FullMapClient';

export const metadata = {
  title: 'Bangladesh Pothole Map – Dear Gormint BD',
  description: 'Live, crowd-sourced Bangladesh pothole map across all 64 districts.',
};

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0f0f10] text-sm text-[#9a9aa2]">
          Loading Bangladesh Pothole Map…
        </div>
      }
    >
      <FullMapClient />
    </Suspense>
  );
}
