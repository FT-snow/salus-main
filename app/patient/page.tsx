'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMutation } from 'convex/react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { cn } from '@/lib/utils';
import { LANGUAGE_LABELS } from '@/lib/i18n';

type FormValues = {
  category: string;
  urgency: 'routine' | 'urgent' | 'emergency';
  language: string;
  symptoms: string;
  consent: boolean;
};

function generateSessionId(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => (b % 36).toString(36))
    .join('');
}

export default function PatientQuestionnairePage() {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const enqueue = useMutation(api.index.enqueueSession);
  const shouldReduceMotion = useReducedMotion();
  const initializedLanguageRef = useRef(false);

  const schema = useMemo(
    () =>
      z.object({
        category: z.string().min(1, t('patient.error.category')),
        urgency: z.enum(['routine', 'urgent', 'emergency']),
        language: z.string().min(1, t('patient.error.language')),
        symptoms: z.string().min(1, t('patient.error.symptoms')),
        consent: z
          .boolean()
          .refine((v) => v === true, t('patient.error.consent')),
      }),
    [t],
  );

  const steps = [
    {
      title: t('patient.steps.basics.title'),
      blurb: t('patient.steps.basics.blurb'),
    },
    {
      title: t('patient.steps.details.title'),
      blurb: t('patient.steps.details.blurb'),
    },
    {
      title: t('patient.steps.confirm.title'),
      blurb: t('patient.steps.confirm.blurb'),
    },
  ] as const;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: '',
      urgency: 'routine',
      language: 'en',
      symptoms: '',
      consent: false,
    },
  });

  useEffect(() => {
    if (initializedLanguageRef.current) return;
    form.setValue('language', lang, {
      shouldValidate: false,
      shouldDirty: false,
      shouldTouch: false,
    });
    initializedLanguageRef.current = true;
  }, [form, lang]);

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const sessionId = generateSessionId();
      const { category, urgency, language, symptoms } = values;
      await enqueue({
        sessionId,
        triage: { category, urgency, language, symptoms },
      });
      router.push(
        `/session/${sessionId}/waiting?role=patient&lang=${language}`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  const stepFields: Array<Array<keyof FormValues>> = [
    ['category', 'urgency'],
    ['language', 'symptoms'],
    ['consent'],
  ];

  async function next() {
    const valid = await form.trigger(stepFields[step], { shouldFocus: true });
    if (valid) {
      setDirection(1);
      setStep((s) => Math.min(s + 1, steps.length - 1));
    }
  }

  function back() {
    if (step === 0) {
      history.back();
      return;
    }
    setDirection(-1);
    setStep((s) => Math.max(0, s - 1));
  }

  const progressValue = Math.round(((step + 1) / steps.length) * 100);

  return (
    <main className="mx-auto grid min-h-dvh max-w-4xl place-items-center px-4 py-8 sm:py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full"
      >
        <Card className="w-full border-primary/15 bg-card/96 shadow-lg">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="text-2xl">
                {t('patient.getCareMinutes')}
              </CardTitle>
              <LanguageSwitcher />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('patient.answerQuickQuestions')}
            </p>
            <div className="mt-4">
              <Progress value={progressValue} />
            </div>
            <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {steps.map((s, i) => {
                const isDone = i < step;
                const isActive = i === step;
                return (
                  <motion.li
                    key={s.title}
                    layout
                    className="flex items-center gap-3 rounded-lg"
                  >
                    <motion.div
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : {
                              scale: isActive ? 1.04 : 1,
                              opacity: isDone || isActive ? 1 : 0.74,
                            }
                      }
                      transition={{ duration: 0.2 }}
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold shadow-xs',
                        isDone &&
                          'border-transparent bg-primary text-primary-foreground shadow-sm',
                        isActive &&
                          'border-primary/60 bg-primary/12 text-foreground ring-1 ring-primary/25',
                        !isDone &&
                          !isActive &&
                          'border-border/80 bg-background/70 text-muted-foreground',
                      )}
                    >
                      {isDone ? <Check className="h-5 w-5" /> : i + 1}
                    </motion.div>
                    <div
                      className={cn(
                        'transition-colors',
                        isActive ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      <div className="text-sm font-medium">{s.title}</div>
                      <div className="text-xs">{s.blurb}</div>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          </CardHeader>

          <Separator />

          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                onKeyDownCapture={(e) => {
                  if (e.key === 'Enter' && step !== steps.length - 1) {
                    e.preventDefault();
                    void next();
                  }
                }}
                className="space-y-7"
              >
                <div className="overflow-hidden">
                  <AnimatePresence
                    mode="wait"
                    custom={direction}
                    initial={false}
                  >
                    <motion.div
                      key={step}
                      custom={direction}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              x: direction > 0 ? 28 : -28,
                            }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              x: direction > 0 ? -28 : 28,
                            }
                      }
                      transition={{ duration: shouldReduceMotion ? 0.1 : 0.22 }}
                      className="space-y-6"
                    >
                      {step === 0 && (
                        <>
                          <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('patient.category')}</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    className="grid grid-cols-2 gap-3 md:grid-cols-4"
                                  >
                                    {[
                                      {
                                        value: 'general',
                                        label: t('patient.category.general'),
                                      },
                                      {
                                        value: 'dermatology',
                                        label: t(
                                          'patient.category.dermatology',
                                        ),
                                      },
                                      {
                                        value: 'respiratory',
                                        label: t(
                                          'patient.category.respiratory',
                                        ),
                                      },
                                      {
                                        value: 'mental_health',
                                        label: t(
                                          'patient.category.mental_health',
                                        ),
                                      },
                                    ].map((opt) => {
                                      const id = `category-${opt.value}`;
                                      const selected =
                                        field.value === opt.value;
                                      return (
                                        <motion.div
                                          key={opt.value}
                                          whileTap={
                                            shouldReduceMotion
                                              ? undefined
                                              : { scale: 0.985 }
                                          }
                                          className="relative"
                                        >
                                          <RadioGroupItem
                                            id={id}
                                            value={opt.value}
                                            className="sr-only"
                                          />
                                          <Label
                                            htmlFor={id}
                                            className={cn(
                                              'flex cursor-pointer select-none items-center justify-center rounded-md border p-3 text-sm transition-colors',
                                              selected
                                                ? 'border-primary/60 bg-primary/12 ring-1 ring-primary/25 shadow-xs'
                                                : 'border-border bg-background/80 hover:bg-muted/70',
                                            )}
                                          >
                                            {opt.label}
                                          </Label>
                                        </motion.div>
                                      );
                                    })}
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage>
                                  {form.formState.errors.category?.message
                                    ? t(form.formState.errors.category.message)
                                    : null}
                                </FormMessage>
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="urgency"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('patient.urgency')}</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    className="grid grid-cols-3 gap-3"
                                  >
                                    {[
                                      {
                                        value: 'routine',
                                        label: t('patient.urgency.routine'),
                                      },
                                      {
                                        value: 'urgent',
                                        label: t('patient.urgency.urgent'),
                                      },
                                      {
                                        value: 'emergency',
                                        label: t('patient.urgency.emergency'),
                                      },
                                    ].map((opt) => {
                                      const id = `urgency-${opt.value}`;
                                      const selected =
                                        field.value === opt.value;
                                      return (
                                        <motion.div
                                          key={opt.value}
                                          whileTap={
                                            shouldReduceMotion
                                              ? undefined
                                              : { scale: 0.985 }
                                          }
                                          className="relative"
                                        >
                                          <RadioGroupItem
                                            id={id}
                                            value={opt.value}
                                            className="sr-only"
                                          />
                                          <Label
                                            htmlFor={id}
                                            className={cn(
                                              'flex cursor-pointer select-none items-center justify-center rounded-md border p-3 text-sm transition-colors',
                                              selected
                                                ? 'border-primary/60 bg-primary/12 ring-1 ring-primary/25 shadow-xs'
                                                : 'border-border bg-background/80 hover:bg-muted/70',
                                            )}
                                          >
                                            {opt.label}
                                          </Label>
                                        </motion.div>
                                      );
                                    })}
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage>
                                  {form.formState.errors.urgency?.message ??
                                    null}
                                </FormMessage>
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {step === 1 && (
                        <>
                          <FormField
                            control={form.control}
                            name="language"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('patient.language')}</FormLabel>
                                <FormControl>
                                  <RadioGroup
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    className="grid grid-cols-2 gap-3 md:grid-cols-4"
                                  >
                                    {[
                                      {
                                        value: 'en',
                                        label: LANGUAGE_LABELS.en,
                                      },
                                      {
                                        value: 'hi',
                                        label: LANGUAGE_LABELS.hi,
                                      },
                                      {
                                        value: 'es',
                                        label: LANGUAGE_LABELS.es,
                                      },
                                      {
                                        value: 'fr',
                                        label: LANGUAGE_LABELS.fr,
                                      },
                                    ].map((opt) => {
                                      const id = `language-${opt.value}`;
                                      const selected =
                                        field.value === opt.value;
                                      return (
                                        <motion.div
                                          key={opt.value}
                                          whileTap={
                                            shouldReduceMotion
                                              ? undefined
                                              : { scale: 0.985 }
                                          }
                                          className="relative"
                                        >
                                          <RadioGroupItem
                                            id={id}
                                            value={opt.value}
                                            className="sr-only"
                                          />
                                          <Label
                                            htmlFor={id}
                                            className={cn(
                                              'flex cursor-pointer select-none items-center justify-center rounded-md border p-3 text-sm transition-colors',
                                              selected
                                                ? 'border-primary/60 bg-primary/12 ring-1 ring-primary/25 shadow-xs'
                                                : 'border-border bg-background/80 hover:bg-muted/70',
                                            )}
                                          >
                                            {opt.label}
                                          </Label>
                                        </motion.div>
                                      );
                                    })}
                                  </RadioGroup>
                                </FormControl>
                                <FormMessage>
                                  {form.formState.errors.language?.message
                                    ? t(form.formState.errors.language.message)
                                    : null}
                                </FormMessage>
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="symptoms"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>
                                  {t('patient.describeIssue')}
                                </FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder={t('patient.briefDescription')}
                                    className="min-h-28"
                                    {...field}
                                  />
                                </FormControl>
                                <FormDescription className="text-muted-foreground">
                                  {t('patient.keepBrief')}
                                </FormDescription>
                                <FormMessage>
                                  {form.formState.errors.symptoms?.message
                                    ? t(form.formState.errors.symptoms.message)
                                    : null}
                                </FormMessage>
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {step === 2 && (
                        <>
                          <div className="rounded-md border border-primary/20 bg-secondary/35 p-4">
                            <div className="mb-3 text-sm font-medium">
                              {t('patient.review')}
                            </div>
                            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                              <div>
                                <dt className="text-muted-foreground">
                                  {t('summary.category')}
                                </dt>
                                <dd className="font-medium capitalize">
                                  {form.getValues('category') || '-'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-muted-foreground">
                                  {t('summary.urgency')}
                                </dt>
                                <dd className="font-medium capitalize">
                                  {form.getValues('urgency') || '-'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-muted-foreground">
                                  {t('summary.language')}
                                </dt>
                                <dd className="font-medium uppercase">
                                  {LANGUAGE_LABELS[
                                    (form.getValues('language') ||
                                      'en') as keyof typeof LANGUAGE_LABELS
                                  ] ||
                                    form.getValues('language') ||
                                    '-'}
                                </dd>
                              </div>
                              <div className="col-span-2">
                                <dt className="text-muted-foreground">
                                  {t('patient.issue')}
                                </dt>
                                <dd className="whitespace-pre-wrap font-medium">
                                  {form.getValues('symptoms') || '-'}
                                </dd>
                              </div>
                            </dl>
                          </div>

                          <FormField
                            control={form.control}
                            name="consent"
                            render={({ field }) => (
                              <FormItem>
                                <div className="flex items-center gap-3">
                                  <input
                                    id="consent"
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-input accent-primary"
                                    checked={field.value}
                                    onChange={(e) =>
                                      field.onChange(e.target.checked)
                                    }
                                  />
                                  <Label
                                    htmlFor="consent"
                                    className="leading-tight"
                                  >
                                    {t('patient.consent')}
                                  </Label>
                                </div>
                                <FormMessage>
                                  {form.formState.errors.consent?.message
                                    ? t(form.formState.errors.consent.message)
                                    : null}
                                </FormMessage>
                              </FormItem>
                            )}
                          />
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={back}
                    className="w-full sm:w-auto"
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> {t('common.back')}
                  </Button>
                  {step < steps.length - 1 ? (
                    <Button
                      type="button"
                      onClick={() => void next()}
                      className="w-full sm:w-auto"
                    >
                      {t('common.next')}{' '}
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto"
                    >
                      {submitting ? t('common.submitting') : t('common.submit')}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
