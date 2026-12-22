'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLayoutEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  TerminalSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { getTuiCommand } from '@/lib/tui-command';

function useLandingScrollAnimations(reducedMotion: boolean) {
  useLayoutEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const revealItems = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      gsap.set(revealItems, { opacity: 0, y: 24 });

      ScrollTrigger.batch(revealItems, {
        start: 'top 84%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.12,
            ease: 'power2.out',
            overwrite: true,
          });
        },
      });

      const headerTween = gsap.fromTo(
        '[data-site-header]',
        {
          backgroundColor: 'rgba(251, 244, 246, 0.74)',
          borderColor: 'rgba(158, 38, 72, 0.16)',
        },
        {
          backgroundColor: 'rgba(251, 244, 246, 0.96)',
          borderColor: 'rgba(158, 38, 72, 0.28)',
          duration: 0.25,
          ease: 'power1.out',
          paused: true,
        },
      );

      ScrollTrigger.create({
        start: 24,
        onUpdate: (self) => {
          if (self.progress > 0) {
            headerTween.play();
          } else {
            headerTween.reverse();
          }
        },
      });

      gsap.to('[data-hero-content]', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-hero]',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    });

    return () => ctx.revert();
  }, [reducedMotion]);
}

export function HomeExperience() {
  const reducedMotion = useReducedMotion() ?? false;
  const { t } = useLanguage();
  const tuiCommand = getTuiCommand('SESSION_ID');
  useLandingScrollAnimations(reducedMotion);

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header
        data-site-header
        className="sticky top-0 z-20 border-b border-border/80 bg-background/92 backdrop-blur-md supports-[backdrop-filter]:bg-background/80"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="inline-flex items-center gap-3">
            <Image
              src="/salus.webp"
              alt="Salus"
              width={132}
              height={42}
              className="h-10 w-auto"
            />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:block" />
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-primary/30 bg-background/60"
            >
              <Link href="/doctor">{t('home.doctorPortal')}</Link>
            </Button>
          </div>
        </div>
      </header>

      <section
        data-hero
        className="mx-auto grid w-full max-w-6xl gap-12 px-4 pb-20 pt-14 md:pt-24"
      >
        <motion.div
          data-hero-content
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          animate={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-4xl text-center"
        >
          <p className="mb-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-primary/75">
            {t('home.tagline')}
          </p>
          <h1 className="font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">
            {t('home.titlePrefix')}{' '}
            <span className="salus-gradient-text">
              {t('home.titleHighlight')}
            </span>{' '}
            {t('home.titleSuffix')}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base text-foreground/75 md:text-lg">
            {t('home.subtitle')}
          </p>
          <div className="mt-4 flex justify-center sm:hidden">
            <LanguageSwitcher />
          </div>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -1.5 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
            >
              <Button asChild size="lg" className="min-w-52 salus-glow-border">
                <Link href="/patient">
                  {t('home.startConsultation')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </motion.div>
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -1.5 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
            >
              <Button
                asChild
                size="lg"
                variant="outline"
                className="min-w-52 border-primary/35 bg-background/70"
              >
                <Link href="/emergency">{t('home.emergencyAccess')}</Link>
              </Button>
            </motion.div>
          </div>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-3">
          <motion.div
            data-reveal
            whileHover={reducedMotion ? undefined : { y: -3 }}
            transition={{ duration: 0.2 }}
            className="lg:col-span-2"
          >
            <Card className="h-full border-primary/20 bg-card/98 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                  <Stethoscope className="h-5 w-5 text-muted-foreground" />
                  {t('home.seeDoctorNow')}
                </CardTitle>
                <CardDescription>{t('home.fillShortTriage')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t('home.fastIntake')}
                </p>
                <Button asChild className="w-full sm:w-auto">
                  <Link href="/patient">{t('home.patientCta')}</Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            data-reveal
            whileHover={reducedMotion ? undefined : { y: -3 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="h-full border-primary/20 bg-secondary/70 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                  {t('home.clinicalRouting')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {t('home.clinicalRoutingBody')}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            data-reveal
            whileHover={reducedMotion ? undefined : { y: -3 }}
            transition={{ duration: 0.2 }}
            className="lg:col-span-3"
          >
            <Card className="border-primary/25 bg-card/92 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TerminalSquare className="h-5 w-5 text-muted-foreground" />
                  {t('home.lowBandwidthFallback')}
                </CardTitle>
                <CardDescription>{t('home.lowBandwidthBody')}</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-md border border-primary/30 bg-foreground px-4 py-3 text-xs text-background">
                  <code>{tuiCommand}</code>
                </pre>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-20 md:pb-24">
        <motion.div
          data-reveal
          whileHover={reducedMotion ? undefined : { y: -2 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-primary/20 bg-card/78 p-6 shadow-md md:p-10"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/75">
            {t('home.whyCredible')}
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-tight md:text-4xl">
            {t('home.failureModes')}
          </h2>
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground md:text-base">
            {t('home.failureModesBody')}
          </p>

          <div className="mt-7 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-primary/15 bg-background/85 p-4">
              <p className="text-sm font-medium">{t('home.resilientFlow')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('home.resilientFlowBody')}
              </p>
            </div>
            <div className="rounded-xl border border-primary/15 bg-background/85 p-4">
              <p className="text-sm font-medium">{t('home.emergencyFirst')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('home.emergencyFirstBody')}
              </p>
            </div>
            <div className="rounded-xl border border-primary/15 bg-background/85 p-4">
              <p className="text-sm font-medium">{t('home.terminalBackup')}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('home.terminalBackupBody')}
              </p>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
