'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { getTuiCommand, hasPublicTuiRelay } from '@/lib/tui-command';

export default function WaitingRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { t, lang } = useLanguage();
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const sessionId = useMemo(
    () => (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '',
    [params],
  );

  const session = useQuery(
    api.index.getSession,
    sessionId ? { sessionId } : 'skip',
  );
  const role = useMemo(
    () => (searchParams.get('role') === 'doctor' ? 'doctor' : 'patient'),
    [searchParams],
  );

  useEffect(() => {
    if (!sessionId) return;
    if (
      session &&
      (session.status === 'claimed' || session.status === 'in_call')
    ) {
      router.push(`/session/${sessionId}?role=${role}&lang=${lang}`);
    }
  }, [session, sessionId, role, router, lang]);

  const tuiCommand = getTuiCommand(sessionId);
  const publicRelayAvailable = hasPublicTuiRelay();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="border-primary/20 bg-card/96 text-card-foreground shadow-md">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <CardTitle>{t('waiting.title')}</CardTitle>
              <LanguageSwitcher />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-md border border-primary/20 bg-secondary/35 p-4">
              <p className="text-sm text-muted-foreground">
                {t('waiting.sessionId')}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  readOnly
                  value={sessionId}
                  className="font-mono bg-background/80"
                />
                <Button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(sessionId)}
                >
                  {t('common.copy')}
                </Button>
              </div>
            </div>

            <div className="rounded-md border border-dashed border-primary/35 bg-background/75 p-4">
              <p className="text-sm text-muted-foreground">
                {publicRelayAvailable
                  ? t('waiting.unstable')
                  : t('waiting.noRelay')}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  readOnly
                  value={tuiCommand}
                  className="font-mono bg-background/80"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigator.clipboard.writeText(tuiCommand)}
                >
                  {t('common.copy')}
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() =>
                  router.push(
                    `/chat?sessionId=${sessionId}&role=${role}&lang=${lang}`,
                  )
                }
              >
                {t('waiting.openAiChat')}
              </Button>
              <Button
                className="w-full sm:w-auto"
                onClick={() =>
                  router.push(`/session/${sessionId}?role=${role}&lang=${lang}`)
                }
              >
                {t('waiting.goCall')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
