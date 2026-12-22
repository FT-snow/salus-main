'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { authClient } from '@/lib/auth-client';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';

export default function DoctorPortalPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [available, setAvailable] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const { data: session, isPending } = authClient.useSession();
  useEffect(() => {
    if (!isPending && !session?.user) router.replace('/doctor/login');
  }, [isPending, session, router]);

  if (isPending || !session?.user) return null;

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
              <CardTitle>{t('doctor.portal')}</CardTitle>
              <LanguageSwitcher />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-6">
              <motion.div
                whileHover={shouldReduceMotion ? undefined : { y: -1.5 }}
                className="flex items-center justify-between rounded-md border border-primary/20 bg-secondary/45 p-3"
              >
                <div>
                  <div className="font-medium">{t('doctor.availability')}</div>
                  <div className="text-sm text-muted-foreground">
                    {t('doctor.availableBody')}
                  </div>
                  <div className="mt-1 text-xs font-medium text-primary/80">
                    {available ? t('doctor.visible') : t('doctor.hidden')}
                  </div>
                </div>
                <Switch checked={available} onCheckedChange={setAvailable} />
              </motion.div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  className="border border-primary/20"
                  onClick={() => router.push('/doctor/queue')}
                >
                  {t('doctor.goToQueue')}
                </Button>
                <Button
                  className="salus-glow-border"
                  onClick={async () => {
                    try {
                      await authClient.signOut();
                    } catch {}
                    router.replace('/doctor/login');
                  }}
                >
                  {t('doctor.logout')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
