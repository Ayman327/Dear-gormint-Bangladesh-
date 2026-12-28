import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Privacy Policy – Dear Gormint BD',
  description: 'Privacy-first design of Dear Gormint BD live pothole map.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0f0f10] text-[#eaeaea]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <p className="text-xs font-semibold text-[#f59e0b]">Privacy by design</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white">Privacy Policy</h1>
        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#a8a8b2]">
          <p>
            Dear Gormint BD is built to map road craters across Bangladesh without collecting
            unnecessary personal information. Public pothole pins and Citizen Reporter posts never
            expose your email address, phone number, or home address.
          </p>
          <h2 className="pt-2 text-lg font-bold text-white">What we store</h2>
          <p>
            When you report a pothole, only the road coordinates (latitude/longitude within
            Bangladesh), district, road landmark, severity level, and optional field note are saved.
            Citizen Reporter posts default to &ldquo;Anonymous Rider&rdquo;.
          </p>
          <h2 className="pt-2 text-lg font-bold text-white">Location permission</h2>
          <p>
            GPS access is requested only when you tap &ldquo;Use my current location&rdquo; or the
            map center button. We never track your location in the background.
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
