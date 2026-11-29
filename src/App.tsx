import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PublicSurpriseView } from './components/public/PublicSurpriseView';
import { UnavailableSurprise } from './components/public/UnavailableSurprise';
import { fetchPublicSurprise } from './services/dataService';
import type { Surprise } from './types/surprise';

export default function App() {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' ||
      window.location.pathname.startsWith('/admin/'));

  const [loading, setLoading] = useState(!isAdminRoute);
  const [surprise, setSurprise] = useState<Surprise | null>(null);

  useEffect(() => {
    if (isAdminRoute) return;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('s');

    let cancelled = false;
    setLoading(true);

    fetchPublicSurprise(slug)
      .then((data) => {
        if (!cancelled) {
          setSurprise(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSurprise(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return <AdminDashboard />;
  }

  if (loading) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center"
        style={{
          background:
            'radial-gradient(circle at 25% 20%, #3d122c 0%, #1d0916 55%, #0e040b 100%)',
          color: '#fdf2f8',
        }}
      >
        <div className="text-sm tracking-wide opacity-80">Preparing your surprise…</div>
      </div>
    );
  }

  if (!surprise) {
    return <UnavailableSurprise />;
  }

  return <PublicSurpriseView surprise={surprise} />;
}
