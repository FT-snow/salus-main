'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AudioLines, MessageSquareText, Phone, Video } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { useLanguage } from '@/components/LanguageProvider';
import { UrgencyTag } from '@/components/UrgencyTag';
import type { CopyKey } from '@/lib/copy';
import { cn } from '@/lib/utils';
import styles from './landing.module.css';
import { PORTRAIT } from './portrait';

const SIGNALS = ['video', 'sound', 'text', 'terminal'] as const;
const QUESTIONS = ['1', '2', '3', '4'] as const;

const FRAME = 'mx-auto max-w-[90rem] px-4 sm:px-8 lg:px-12';
const HEADING =
  'text-[2rem] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-5xl lg:text-6xl';

export function HomeExperience() {
  const { t } = useLanguage();

  return (
    <>
      <AppHeader className="max-w-[90rem] sm:px-8 lg:px-12">
        <nav className="hidden items-center md:flex">
          <NavLink href="#how">{t('landing.navHow')}</NavLink>
          <NavLink href="#questions">{t('landing.navQuestions')}</NavLink>
        </nav>
        <NavLink href="/doctor">{t('landing.doctors')}</NavLink>
      </AppHeader>
      <main id="main">
        <Hero />
        <How />
        <Emergency />
        <StepDown />
        <Questions />
        <Close />
      </main>
      <Footer />
    </>
  );
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold leading-tight hover:bg-secondary"
    >
      {children}
    </Link>
  );
}

function StartLink({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <Link
      href="/patient"
      className={cn(
        'inline-flex min-h-14 items-center justify-center rounded-md px-8 text-xl font-semibold',
        className,
      )}
    >
      {t('landing.start')}
    </Link>
  );
}

function Hero() {
  const { t } = useLanguage();

  return (
    <section className={styles.hero}>
      {SIGNALS.map((signal) => (
        <input
          key={signal}
          type="radio"
          name="signal"
          id={`signal-${signal}`}
          data-signal={signal}
          defaultChecked={signal === 'video'}
          aria-label={`${t('landing.signal')}: ${t(`landing.${signal}`)}`}
          className={styles.radio}
        />
      ))}
      <div
        className={cn(
          styles.grid,
          'grid lg:min-h-[calc(100svh-4.1rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]',
        )}
      >
        <div className="flex flex-col justify-center px-4 py-8 sm:px-8 sm:py-14 lg:px-12">
          <h1 className="max-w-[12ch] text-[2.75rem] font-semibold leading-[0.95] tracking-[-0.03em] max-lg:max-w-[16ch] sm:text-7xl lg:max-w-none xl:text-[5.5rem]">
            {t('landing.title')}
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-snug sm:mt-8 sm:text-xl">
            {t('landing.lede')}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-10">
            <StartLink className={cn(styles.action, 'max-sm:w-full')} />
            <Link
              href="/emergency"
              prefetch={false}
              className="inline-flex min-h-12 items-center gap-2 text-lg font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              <Phone className="size-5" aria-hidden />
              {t('landing.emergency')}
            </Link>
          </div>
        </div>

        <div className={cn(styles.stage, 'h-[30rem] sm:h-[38rem] lg:h-auto')}>
          <div className={styles.screen} data-ui>
            <div className={cn(styles.pane, styles.paneVideo)}>
              <img
                src="/hygieia.webp"
                alt={t('landing.imageAlt')}
                width={760}
                height={709}
                fetchPriority="high"
              />
            </div>
            <div className={cn(styles.pane, styles.paneSound, styles.pixels)}>
              <img
                src="/hygieia-small.webp"
                alt={t('landing.imageAlt')}
                width={26}
                height={24}
              />
            </div>
            <div className={cn(styles.pane, styles.paneText, styles.chat)}>
              <ChatSample />
            </div>
            <div
              className={cn(styles.pane, styles.paneTerminal, styles.terminal)}
            >
              <pre role="img" aria-label={t('landing.asciiAlt')}>
                {PORTRAIT}
              </pre>
            </div>
          </div>
          <div className="min-h-[6.5rem] bg-foreground px-4 py-4 text-lg leading-snug text-white sm:min-h-[5.25rem] sm:px-6">
            {SIGNALS.map((signal) => (
              <p
                key={signal}
                className={cn(
                  styles.note,
                  styles[
                    `note${signal[0].toUpperCase()}${signal.slice(1)}` as keyof typeof styles
                  ],
                )}
              >
                {t(`landing.${signal}Note` as CopyKey)}
              </p>
            ))}
          </div>
          <div className={styles.switch}>
            {SIGNALS.map((signal, i) => (
              <label
                key={signal}
                htmlFor={`signal-${signal}`}
                data-signal={signal}
              >
                <SignalBars strength={4 - i} />
                {t(`landing.${signal}`)}
              </label>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SignalBars({ strength }: { strength: number }) {
  return (
    <span className={styles.bars} aria-hidden>
      {[1, 2, 3, 4].map((bar) => (
        <i key={bar} className={bar > strength ? styles.off : undefined} />
      ))}
    </span>
  );
}

function ChatSample() {
  const { t } = useLanguage();
  return (
    <>
      <div className="max-w-[26rem] justify-self-end text-right">
        <p className="text-base text-muted-foreground">
          {t('session.patient')}
        </p>
        <p className="rounded-md bg-primary px-5 py-3.5 text-left text-xl leading-snug text-white sm:text-2xl">
          {t('landing.chatPatient')}
        </p>
      </div>
      <div className="max-w-[26rem]">
        <p className="text-base text-muted-foreground">{t('session.doctor')}</p>
        <p className="rounded-md bg-secondary px-5 py-3.5 text-xl leading-snug sm:text-2xl">
          {t('landing.chatDoctor')}
        </p>
      </div>
    </>
  );
}

function How() {
  const { t } = useLanguage();
  const step = 'flex flex-col gap-4 px-4 py-10 sm:px-8 lg:px-12 lg:py-14';

  return (
    <section id="how" className="bg-white">
      <h2 className={cn(HEADING, styles.rise, FRAME, 'py-14 lg:py-24')}>
        {t('landing.howTitle')}
      </h2>
      <ol className="grid lg:grid-cols-[5fr_4fr_4fr]">
        <li className={cn(step, 'bg-wine text-white')}>
          <h3 className="text-3xl font-semibold leading-tight">
            {t('landing.how1Title')}
          </h3>
          <p className="max-w-[32rem] text-lg">{t('landing.how1Body')}</p>
          <ul
            data-ui
            className={cn(
              styles.rise,
              'mt-auto grid gap-2 pt-6 text-foreground',
            )}
          >
            {(['general', 'dermatology', 'respiratory'] as const).map(
              (category, i) => (
                <li
                  key={category}
                  className="flex items-center gap-4 rounded-md bg-white px-4 py-3"
                >
                  <span
                    aria-hidden
                    className={cn(
                      'size-5 shrink-0 rounded-full border-2 border-input',
                      i === 1 && 'border-[6px] border-primary',
                    )}
                  />
                  <span className="leading-snug">
                    <span className="block text-lg font-semibold">
                      {t(`category.${category}`)}
                    </span>
                    {t(`patient.category.${category}`)}
                  </span>
                </li>
              ),
            )}
          </ul>
        </li>
        <li className={cn(step, 'bg-rose')}>
          <h3 className="text-3xl font-semibold leading-tight">
            {t('landing.how2Title')}
          </h3>
          <p className="max-w-[32rem] text-lg">{t('landing.how2Body')}</p>
          <div
            data-ui
            className={cn(
              styles.rise,
              'mt-auto grid justify-items-start gap-2 rounded-md bg-white p-5',
            )}
          >
            <p className="text-2xl font-semibold leading-tight">
              {t('landing.how2Status')}
            </p>
            <p className="text-lg leading-snug">{t('landing.how2Known')}</p>
            <p className="flex items-center gap-2">
              <UrgencyTag urgency="urgent" /> {t('category.dermatology')}
            </p>
          </div>
        </li>
        <li className={cn(step, 'bg-blush')}>
          <h3 className="text-3xl font-semibold leading-tight">
            {t('landing.how3Title')}
          </h3>
          <p className="max-w-[32rem] text-lg">{t('landing.how3Body')}</p>
          <div
            data-ui
            className={cn(
              styles.rise,
              'mt-auto grid grid-cols-3 overflow-hidden rounded-md bg-white text-lg font-semibold',
            )}
          >
            {(
              [
                ['video', Video],
                ['sound', AudioLines],
                ['text', MessageSquareText],
              ] as const
            ).map(([mode, Icon], i) => (
              <span
                key={mode}
                className={cn(
                  'grid min-h-24 content-center justify-items-center gap-1.5',
                  i === 1 && 'bg-primary text-white',
                )}
              >
                <Icon className="size-6" aria-hidden />
                {t(`session.mode.${mode}`)}
              </span>
            ))}
          </div>
        </li>
      </ol>
    </section>
  );
}

function Emergency() {
  const { t } = useLanguage();
  return (
    <section className="bg-emergency text-white">
      <div
        className={cn(
          FRAME,
          'grid items-end gap-x-16 gap-y-8 py-16 lg:grid-cols-[7fr_5fr] lg:py-28',
        )}
      >
        <h2
          className={cn(
            styles.rise,
            'text-[2.75rem] font-semibold leading-[0.95] tracking-[-0.03em] sm:text-7xl xl:text-8xl',
          )}
        >
          {t('landing.emTitle')}
        </h2>
        <div className={styles.rise}>
          <p className="text-xl leading-snug">{t('landing.emBody')}</p>
          <Link
            href="/emergency"
            prefetch={false}
            className="mt-7 inline-flex min-h-14 items-center gap-3 rounded-md bg-white px-6 text-xl font-semibold leading-tight text-emergency hover:bg-emergency-soft focus-visible:outline-white"
          >
            <Phone className="size-5 shrink-0" aria-hidden />
            {t('landing.emLink')}
          </Link>
        </div>
      </div>
    </section>
  );
}

function StepDown() {
  const { t } = useLanguage();
  const tones = [
    'bg-wine text-white',
    'bg-rose',
    'bg-blush',
    'bg-night text-white',
  ];

  return (
    <section className="bg-white py-16 lg:py-28">
      <div
        className={cn(
          FRAME,
          'grid gap-x-16 gap-y-4 pb-10 lg:grid-cols-2 lg:pb-16',
        )}
      >
        <h2 className={cn(HEADING, styles.rise)}>{t('landing.dropTitle')}</h2>
        <p className={cn(styles.rise, 'self-end text-xl leading-snug')}>
          {t('landing.dropBody')}
        </p>
      </div>
      <table className="block w-full text-left md:table">
        <thead className="max-md:sr-only">
          <tr>
            <th className="w-[32%] pb-3 pl-4 text-lg font-semibold sm:pl-8 lg:pl-12">
              {t('landing.dropStep')}
            </th>
            <th className="w-[34%] pb-3 pr-6 text-lg font-semibold">
              {t('landing.dropNeed')}
            </th>
            <th className="pb-3 pr-4 text-lg font-semibold sm:pr-8 lg:pr-12">
              {t('landing.dropHow')}
            </th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {SIGNALS.map((signal, i) => {
            const name = `landing.drop${signal[0].toUpperCase()}${signal.slice(1)}`;
            return (
              <tr
                key={signal}
                className={cn(
                  tones[i],
                  'text-lg leading-snug max-md:grid max-md:gap-1.5 max-md:px-4 max-md:py-5 sm:max-md:px-8',
                )}
              >
                <th
                  scope="row"
                  className="font-semibold md:py-7 md:pl-8 lg:pl-12"
                >
                  <span className="flex items-center gap-4 text-3xl leading-none lg:text-4xl">
                    <SignalBars strength={4 - i} />
                    {t(`landing.${signal}`)}
                  </span>
                </th>
                <td className="md:pr-6">{t(`${name}Need` as CopyKey)}</td>
                <td className="md:pr-8 lg:pr-12">
                  {t(`${name}How` as CopyKey)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Questions() {
  const { t } = useLanguage();
  return (
    <section id="questions">
      <div className="bg-blush">
        <h2 className={cn(HEADING, styles.rise, FRAME, 'pb-10 pt-16 lg:pt-24')}>
          {t('landing.faqTitle')}
        </h2>
      </div>
      {QUESTIONS.map((n, i) => (
        <div key={n} className={i % 2 ? 'bg-blush' : 'bg-muted'}>
          <div
            className={cn(
              FRAME,
              'grid gap-x-16 gap-y-3 py-9 lg:grid-cols-2 lg:py-12',
            )}
          >
            <h3
              className={cn(
                styles.rise,
                'text-2xl font-semibold leading-tight lg:text-3xl',
              )}
            >
              {t(`landing.q${n}`)}
            </h3>
            <p className={cn(styles.rise, 'max-w-[40rem] text-lg')}>
              {t(`landing.a${n}`)}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}

function Close() {
  const { t } = useLanguage();
  return (
    <section className="grid lg:grid-cols-[2fr_1fr]">
      <div className="bg-wine px-4 py-16 text-white sm:px-8 lg:px-12 lg:py-24">
        <div className={styles.rise}>
          <h2 className={HEADING}>{t('landing.closeTitle')}</h2>
          <p className="mt-4 text-xl">{t('landing.closeBody')}</p>
          <StartLink className="mt-8 bg-white text-wine transition-colors hover:bg-blush focus-visible:outline-white" />
        </div>
      </div>
      <div className="bg-rose px-4 py-12 sm:px-8 lg:px-12 lg:py-24">
        <h2 className="text-3xl font-semibold leading-tight">
          {t('landing.doctorTitle')}
        </h2>
        <p className="mt-3 text-lg">{t('landing.doctorBody')}</p>
        <Link
          href="/doctor/login"
          prefetch={false}
          className="mt-5 inline-flex min-h-11 items-center text-lg font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
        >
          {t('landing.doctorLink')}
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-white">
      <div
        className={cn(
          FRAME,
          'grid gap-x-16 gap-y-6 py-12 lg:grid-cols-2 lg:items-end',
        )}
      >
        <p className="max-w-[36rem] text-xl leading-snug">
          {t('landing.name')}
        </p>
        <p className="text-base text-muted-foreground">
          {t('landing.credit')}{' '}
          <a
            className="underline underline-offset-4"
            href="https://commons.wikimedia.org/w/index.php?curid=78234532"
          >
            Wikimedia Commons
          </a>
          {', '}
          <a
            className="underline underline-offset-4"
            href="https://creativecommons.org/licenses/by-sa/4.0/"
          >
            CC BY-SA 4.0
          </a>
        </p>
      </div>
    </footer>
  );
}
