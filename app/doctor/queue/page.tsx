'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'next/navigation';
import { api } from '@/convex/_generated/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguage } from '@/components/LanguageProvider';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LANGUAGE_LABELS } from '@/lib/i18n';

type QueueItem = {
  sessionId: string;
  category: string;
  urgency: 'routine' | 'urgent' | 'emergency';
  language: string;
};

export default function DoctorQueuePage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [filterUrgency, setFilterUrgency] = useState<
    'all' | QueueItem['urgency']
  >('all');
  const [search, setSearch] = useState('');
  const shouldReduceMotion = useReducedMotion();

  const queue = useQuery(api.index.listQueue, {});
  const claim = useMutation(api.index.claimSession);

  const items: Array<QueueItem> = (queue ?? []).map((s) => ({
    sessionId: s.sessionId,
    category: s.triage.category,
    urgency: s.triage.urgency,
    language: s.triage.language,
  }));

  const sorted = useMemo(() => {
    const filtered = items.filter(
      (x) =>
        (filterUrgency === 'all' || x.urgency === filterUrgency) &&
        (search === '' || x.sessionId.includes(search.trim())),
    );

    const urgencyRank: Record<QueueItem['urgency'], number> = {
      routine: 2,
      urgent: 1,
      emergency: 0,
    };

    return [...filtered].sort(
      (a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency],
    );
  }, [filterUrgency, items, search]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="border-primary/20 bg-card/96 text-card-foreground shadow-md">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <CardTitle>{t('doctor.queue')}</CardTitle>
              <LanguageSwitcher />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-primary/15 bg-secondary/35 p-3">
              <div className="w-40">
                <Select
                  value={filterUrgency}
                  onValueChange={(v) =>
                    setFilterUrgency(v as 'all' | QueueItem['urgency'])
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('patient.urgency')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t('doctor.urgency.all')}
                    </SelectItem>
                    <SelectItem value="routine">
                      {t('doctor.urgency.routine')}
                    </SelectItem>
                    <SelectItem value="urgent">
                      {t('doctor.urgency.urgent')}
                    </SelectItem>
                    <SelectItem value="emergency">
                      {t('doctor.urgency.emergency')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-48 flex-1">
                <Input
                  placeholder={t('doctor.searchSession')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <motion.div
              layout
              className="grid grid-cols-1 gap-3 md:grid-cols-2"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {sorted.length === 0 ? (
                  <motion.div
                    key="empty"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={
                      shouldReduceMotion ? undefined : { opacity: 1, y: 0 }
                    }
                    exit={
                      shouldReduceMotion ? undefined : { opacity: 0, y: -8 }
                    }
                    className="rounded-md border border-primary/15 bg-muted/35 p-4 text-sm text-muted-foreground"
                  >
                    {t('doctor.noQueue')}
                  </motion.div>
                ) : (
                  sorted.map((q, index) => (
                    <motion.div
                      key={q.sessionId}
                      layout
                      initial={
                        shouldReduceMotion
                          ? false
                          : { opacity: 0, y: 12, scale: 0.99 }
                      }
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : {
                              opacity: 1,
                              y: 0,
                              scale: 1,
                              transition: {
                                duration: 0.22,
                                delay: index * 0.03,
                              },
                            }
                      }
                      exit={
                        shouldReduceMotion
                          ? undefined
                          : {
                              opacity: 0,
                              y: -8,
                              transition: { duration: 0.15 },
                            }
                      }
                      whileHover={shouldReduceMotion ? undefined : { y: -1.5 }}
                      className={
                        q.urgency === 'emergency'
                          ? 'flex items-center justify-between rounded-md border border-destructive/40 border-l-[6px] border-l-destructive bg-destructive/10 p-3 shadow-sm'
                          : q.urgency === 'urgent'
                            ? 'flex items-center justify-between rounded-md border border-primary/35 border-l-[6px] border-l-primary bg-primary/10 p-3 shadow-sm'
                            : 'flex items-center justify-between rounded-md border border-border/80 border-l-[6px] border-l-muted-foreground/35 bg-muted/40 p-3'
                      }
                    >
                      <div className="space-y-1">
                        <div className="font-medium">{q.sessionId}</div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{q.category}</span>
                          <Badge
                            variant={
                              q.urgency === 'emergency'
                                ? 'destructive'
                                : 'secondary'
                            }
                            className={
                              q.urgency === 'urgent'
                                ? 'border-primary/35 bg-primary/15 text-primary'
                                : ''
                            }
                          >
                            {t(`doctor.urgency.${q.urgency}`)}
                          </Badge>
                          <span>
                            {LANGUAGE_LABELS[
                              q.language as keyof typeof LANGUAGE_LABELS
                            ] || q.language.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <Button
                        className="ml-3 shrink-0"
                        onClick={async () => {
                          await claim({
                            sessionId: q.sessionId,
                            doctorId: 'doctor-local',
                          });
                          router.push(
                            `/session/${q.sessionId}?role=doctor&lang=${q.language}`,
                          );
                        }}
                      >
                        {t('doctor.claimJoin')}
                      </Button>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
