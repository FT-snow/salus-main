'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/components/LanguageProvider';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LANGUAGE_LABELS } from '@/lib/i18n';

export default function SummaryPage() {
  const params = useParams<{ id: string }>();
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const sessionId = useMemo(
    () => (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '',
    [params],
  );

  const triageRaw =
    typeof window !== 'undefined'
      ? localStorage.getItem(`salus:session:${sessionId}:triage`)
      : null;
  const triage = triageRaw ? JSON.parse(triageRaw) : null;
  const notesRaw =
    typeof window !== 'undefined'
      ? localStorage.getItem(`salus:session:${sessionId}:notes`)
      : null;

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
              <CardTitle>{t('summary.title')}</CardTitle>
              <LanguageSwitcher />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-primary/15 bg-secondary/35 p-3 text-sm text-muted-foreground">
              {t('summary.session')}: {sessionId}
            </div>
            {triage ? (
              <div className="space-y-1 rounded-md border border-primary/15 bg-background/80 p-3 text-sm">
                <div>
                  <span className="font-medium">{t('summary.category')}:</span>{' '}
                  {triage.category}
                </div>
                <div>
                  <span className="font-medium">{t('summary.urgency')}:</span>{' '}
                  {triage.urgency}
                </div>
                <div>
                  <span className="font-medium">{t('summary.language')}:</span>{' '}
                  {LANGUAGE_LABELS[
                    triage.language as keyof typeof LANGUAGE_LABELS
                  ] || triage.language}
                </div>
                <div>
                  <span className="font-medium">{t('summary.complaint')}:</span>{' '}
                  {triage.symptoms}
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                {t('summary.noTriage')}
              </div>
            )}

            {notesRaw ? (
              <div className="space-y-1 rounded-md border border-primary/15 bg-background/80 p-3 text-sm">
                <div className="font-medium">{t('summary.notes')}</div>
                <div className="whitespace-pre-wrap text-muted-foreground">
                  {notesRaw}
                </div>
              </div>
            ) : null}

            <div className="rounded-md border border-dashed border-primary/35 bg-secondary/35 p-3 text-sm text-muted-foreground">
              {t('summary.aiPending')}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => window.print()}
              >
                {t('summary.print')}
              </Button>
              <Button
                className="w-full sm:w-auto"
                onClick={() => history.back()}
              >
                {t('summary.back')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
