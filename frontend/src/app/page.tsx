'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin');
  }, [router]);

  return (
    <div className="h-full flex items-center justify-center p-8 bg-background text-muted text-xs font-mono">
      Redirecting to Access AI Gateway Console...
    </div>
  );
}
