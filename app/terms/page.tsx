import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Terms of Use – Dear Gormint BD',
  description: 'Terms of Use and satire disclaimer for Dear Gormint BD.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0f0f10] text-[#eaeaea]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <p className="text-xs font-semibold text-[#f59e0b]">Satire &amp; Civic Safety</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white">Terms of Use</h1>
        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#a8a8b2]">
          <p>
            Dear Gormint BD (Dear Government Bangladesh) is an independent, satirical open-source
            civic web platform. It is not affiliated with, endorsed by, or connected to the
            Government of Bangladesh, DNCC, DSCC, RHD, LGED, or any municipal authority.
          </p>
          <h2 className="pt-2 text-lg font-bold text-white">Humorous Bump-Bill Estimates</h2>
          <p>
            All BDT (৳) bump-bill calculations (Minor ৳10, Major ৳50, Severe ৳200, Bad-stretch
            surcharge ৳250) are satirical estimates meant to highlight poor road conditions and are
            not real financial or legal claims.
          </p>
          <h2 className="pt-2 text-lg font-bold text-white">Road Safety</h2>
          <p>
            Never use your phone while riding or driving. Only pin potholes or submit citizen
            reports when safely parked off the roadway.
          </p>
          <div className="pt-4">
            <Link href="/" className="text-sm font-semibold text-[#f59e0b] hover:underline">
              ← Back to Bangladesh Pothole Map
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
