'use client';

import { useEffect, useState } from 'react';
import { useConvexConnectionState } from 'convex/react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { useOnline } from '@/hooks/use-online';

export function useServerConnection() {
  const online = useOnline();
  const { isWebSocketConnected } = useConvexConnectionState();
  return { online, connected: online && isWebSocketConnected };
}

export function ConnectionNotice() {
  const { t } = useLanguage();
  const { online, connected } = useServerConnection();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (connected) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [connected]);

  const message = !online
    ? t('common.offline')
    : !connected && slow
      ? t('common.reconnecting')
      : null;

  return (
    <div role="status" className="no-print">
      {message ? (
        <p className="flex items-start gap-2 bg-urgent-soft px-4 py-3 text-urgent sm:px-6">
          <WifiOff className="mt-0.5 size-5 shrink-0" aria-hidden />
          {message}
        </p>
      ) : null}
    </div>
  );
}
