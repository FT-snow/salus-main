'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation } from 'convex/react';
import { Loader2, Phone } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { ChoiceGroup, FieldError } from '@/components/ChoiceGroup';
import {
  ConnectionNotice,
  useServerConnection,
} from '@/components/ConnectionNotice';
import { useLanguage } from '@/components/LanguageProvider';
import { UrgencyTag } from '@/components/UrgencyTag';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { CopyKey } from '@/lib/copy';
import type { AppLanguage } from '@/lib/i18n';
import {
  CATEGORIES,
  categoryLabel,
  generateSessionId,
  languageLabel,
  type Category,
  type Urgency,
} from '@/lib/triage';

type Answers = {
  category: Category | '';
  urgency: Urgency | '';
  language: AppLanguage | '';
  symptoms: string;
  consent: boolean;
};

type Errors = Partial<Record<keyof Answers, CopyKey>>;

const DRAFT_KEY = 'salus:triage-draft';
const EMPTY: Answers = {
  category: '',
  urgency: '',
  language: '',
  symptoms: '',
  consent: false,
};
const STEPS = ['qCategory', 'qUrgency', 'qDetails', 'qReview'] as const;

function findErrors(step: number, answers: Answers): Errors {
  if (step === 0 && !answers.category)
    return { category: 'patient.error.category' };
  if (step === 1 && !answers.urgency)
    return { urgency: 'patient.error.urgency' };
  if (step === 2 && !answers.symptoms.trim())
    return { symptoms: 'patient.error.symptoms' };
  if (step === 3 && !answers.consent)
    return { consent: 'patient.error.consent' };
  return {};
}

export default function PatientQuestionnairePage() {
  const router = useRouter();
  const { t, lang, labels, options } = useLanguage();
  const { connected } = useServerConnection();
  const enqueue = useMutation(api.index.enqueueSession);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sessionIdRef = useRef<string | null>(null);
  const movedRef = useRef(false);

  const language = answers.language || lang;
  const isLast = step === STEPS.length - 1;

  // sessionStorage: a reload on a bad connection keeps the answers, closing
  // the tab forgets them.
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) setAnswers({ ...EMPTY, ...JSON.parse(draft), consent: false });
    } catch {}
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
    } catch {}
  }, [answers, draftLoaded]);

  useEffect(() => {
    if (!movedRef.current) return;
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  function update<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
    setErrors({});
    setFailed(false);
  }

  function goTo(next: number) {
    movedRef.current = true;
    setErrors({});
    setFailed(false);
    setStep(next);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const found = findErrors(step, answers);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      formRef.current
        ?.querySelector<HTMLElement>('input:not([type=hidden]), textarea')
        ?.focus();
      return;
    }
    if (!isLast) {
      goTo(step + 1);
      return;
    }

    setSubmitting(true);
    setFailed(false);
    // Reused on a retry, so a request that did arrive is not queued twice.
    sessionIdRef.current ??= generateSessionId();
    const sessionId = sessionIdRef.current;
    try {
      await enqueue({
        sessionId,
        triage: {
          category: answers.category,
          urgency: answers.urgency as Urgency,
          language,
          symptoms: answers.symptoms.trim(),
        },
      });
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.push(
        `/session/${sessionId}/waiting?role=patient&lang=${language}`,
      );
    } catch {
      setFailed(true);
      setSubmitting(false);
    }
  }

  const review = [
    {
      step: 0,
      label: t('patient.labelCategory'),
      value: categoryLabel(t, answers.category),
    },
    {
      step: 1,
      label: t('patient.labelUrgency'),
      value: answers.urgency ? <UrgencyTag urgency={answers.urgency} /> : null,
    },
    { step: 2, label: t('patient.labelSymptoms'), value: answers.symptoms },
    {
      step: 2,
      label: t('patient.labelLanguage'),
      value: languageLabel(language),
    },
  ];

  return (
    <>
      <AppHeader />
      <ConnectionNotice />
      <main id="main" className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:px-6">
        <div className="mb-8">
          <p className="mb-2 text-muted-foreground" aria-live="polite">
            {t('patient.progress', { step: step + 1, total: STEPS.length })}
          </p>
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((name, i) => (
              <span
                key={name}
                className={`h-2 flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-accent'}`}
              />
            ))}
          </div>
        </div>

        <form ref={formRef} onSubmit={onSubmit} noValidate>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-semibold leading-tight outline-none sm:text-4xl"
          >
            {t(`patient.${STEPS[step]}`)}
          </h1>

          {step === 0 ? (
            <div className="mt-3 grid gap-6">
              <p className="text-lg text-muted-foreground">
                {t('patient.categoryHint')}
              </p>
              <ChoiceGroup
                name="category"
                legend={t('patient.qCategory')}
                hideLegend
                value={answers.category}
                onChange={(value) => update('category', value)}
                error={errors.category && t(errors.category)}
                choices={CATEGORIES.map((value) => ({
                  value,
                  label: t(`category.${value}`),
                  hint: t(`patient.category.${value}`),
                }))}
              />
            </div>
          ) : null}

          {step === 1 ? (
            <div className="mt-3 grid gap-6">
              <p className="text-lg text-muted-foreground">
                {t('patient.urgencyHint')}
              </p>
              <ChoiceGroup
                name="urgency"
                legend={t('patient.qUrgency')}
                hideLegend
                value={answers.urgency}
                onChange={(value) => update('urgency', value)}
                error={errors.urgency && t(errors.urgency)}
                choices={(['routine', 'urgent', 'emergency'] as const).map(
                  (value) => ({
                    value,
                    label: t(`urgency.${value}`),
                    hint: t(`patient.urgency.${value}`),
                  }),
                )}
              />
              <div role="alert">
                {answers.urgency === 'emergency' ? (
                  <div className="grid gap-4 rounded-md bg-emergency p-5 text-white">
                    <p className="text-lg font-semibold">
                      {t('patient.emergencyNote')}
                    </p>
                    <Link
                      href="/emergency"
                      className="inline-flex min-h-12 items-center gap-2 justify-self-start rounded-md bg-white px-5 font-semibold text-emergency focus-visible:outline-white hover:bg-emergency-soft"
                    >
                      <Phone className="size-5" aria-hidden />
                      {t('patient.emergencyLink')}
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mt-6 grid gap-8">
              <div className="grid gap-2">
                <label htmlFor="symptoms" className="text-lg font-semibold">
                  {t('patient.symptoms')}
                </label>
                <p id="symptoms-hint" className="text-muted-foreground">
                  {t('patient.symptomsHint')}
                </p>
                <Textarea
                  id="symptoms"
                  rows={5}
                  className="min-h-36 text-lg"
                  value={answers.symptoms}
                  onChange={(e) => update('symptoms', e.target.value)}
                  aria-describedby="symptoms-hint symptoms-error"
                  aria-invalid={errors.symptoms ? true : undefined}
                />
                {errors.symptoms ? (
                  <FieldError id="symptoms-error">
                    {t(errors.symptoms)}
                  </FieldError>
                ) : null}
              </div>
              <ChoiceGroup
                name="language"
                legend={t('patient.language')}
                value={language}
                onChange={(value) => update('language', value)}
                className="grid-cols-2"
                choices={options.map((code) => ({
                  value: code,
                  label: labels[code],
                  lang: code,
                }))}
              />
            </div>
          ) : null}

          {isLast ? (
            <div className="mt-3 grid gap-6">
              <p className="text-lg text-muted-foreground">
                {t('patient.reviewHint')}
              </p>
              <dl className="grid gap-5 rounded-md bg-muted p-5">
                {review.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <dt className="text-sm text-muted-foreground">
                        {item.label}
                      </dt>
                      <dd className="whitespace-pre-wrap text-lg font-semibold [overflow-wrap:anywhere]">
                        {item.value}
                      </dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => goTo(item.step)}
                      disabled={submitting}
                      aria-label={t('patient.changeItem', { item: item.label })}
                      className="min-h-11 shrink-0 cursor-pointer rounded-md px-3 font-semibold text-primary underline underline-offset-4 hover:bg-accent"
                    >
                      {t('patient.change')}
                    </button>
                  </div>
                ))}
              </dl>
              <div className="grid gap-2">
                <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-md border border-input px-4 py-3 text-lg hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={answers.consent}
                    onChange={(e) => update('consent', e.target.checked)}
                    aria-invalid={errors.consent ? true : undefined}
                    aria-describedby="consent-error"
                    className="size-6 shrink-0 accent-primary"
                  />
                  {t('patient.consent')}
                </label>
                {errors.consent ? (
                  <FieldError id="consent-error">
                    {t(errors.consent)}
                  </FieldError>
                ) : null}
              </div>
            </div>
          ) : null}

          <div role="status" className="mt-6">
            {submitting && !connected ? (
              <p className="rounded-md bg-urgent-soft p-4 text-urgent">
                {t('patient.sendingOffline')}
              </p>
            ) : null}
            {failed ? (
              <p className="rounded-md bg-emergency-soft p-4 font-semibold text-destructive">
                {t('patient.sendFailed')}
              </p>
            ) : null}
          </div>

          <div className="mt-8 flex gap-3">
            {step === 0 ? (
              <Button asChild variant="outline" size="lg">
                <Link href="/">{t('common.back')}</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={submitting}
                onClick={() => goTo(step - 1)}
              >
                {t('common.back')}
              </Button>
            )}
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="flex-1"
            >
              {submitting ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : null}
              {submitting
                ? t('patient.sending')
                : isLast
                  ? t('patient.send')
                  : t('common.next')}
            </Button>
          </div>
          <p className="mt-4 text-muted-foreground">{t('patient.draftNote')}</p>
        </form>
      </main>
    </>
  );
}
