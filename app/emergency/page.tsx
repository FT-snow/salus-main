'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/components/LanguageProvider';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

function generateSessionId(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => (b % 36).toString(36))
    .join('');
}

export default function EmergencyPage() {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const enqueue = useMutation(api.index.enqueueSession);
  const shouldReduceMotion = useReducedMotion();
  const [error, setError] = useState<string | null>(null);
  const [enqueuedSessionId, setEnqueuedSessionId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sessionId = generateSessionId();
        setEnqueuedSessionId(sessionId);
        await enqueue({
          sessionId,
          triage: {
            category: 'general',
            urgency: 'emergency',
            language: lang,
            symptoms: t('emergency.assistanceRequested'),
          },
        });
        if (!cancelled)
          router.replace(
            `/session/${sessionId}/waiting?role=patient&lang=${lang}`,
          );
      } catch {
        setError(t('emergency.failed'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enqueue, router, lang, t]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="border-destructive/35 bg-card/95 text-card-foreground shadow-md">
          <CardHeader>
            <div className="mb-2 flex justify-end">
              <LanguageSwitcher />
            </div>
            <CardTitle className="text-destructive">
              {t('emergency.starting')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? (
              <>
                <div className="text-sm text-destructive">{error}</div>
                <div className="flex gap-2">
                  <Button onClick={() => router.replace('/')}>
                    {t('emergency.back')}
                  </Button>
                  {enqueuedSessionId ? (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        router.replace(
                          `/session/${enqueuedSessionId}/waiting?role=patient&lang=${lang}`,
                        )
                      }
                    >
                      {t('emergency.openWaiting')}
                    </Button>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="rounded-md border border-primary/20 bg-secondary/40 p-3 text-sm text-muted-foreground">
                {t('emergency.waiting')}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
