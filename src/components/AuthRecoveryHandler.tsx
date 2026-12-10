'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function AuthRecoveryHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const code = searchParams.get('code');
    if (code && searchParams.get('type') === 'recovery' && window.location.pathname !== '/reset-password') {
      router.replace('/reset-password?' + new URLSearchParams({ code, type: 'recovery' }));
    }
  }, [router, searchParams]);

  return null;
}
