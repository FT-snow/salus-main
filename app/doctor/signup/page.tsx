'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';
import { useLanguage } from '@/components/LanguageProvider';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export default function DoctorSignupPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && session?.user) router.replace('/doctor');
  }, [isPending, session, router]);

  if (isPending || session?.user) return null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) return;
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const REQUIRED_CODE = 'SALUSDOC';
      if (authCode.trim() !== REQUIRED_CODE) {
        setError(t('doctor.error.invalidCode'));
        return;
      }
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (error) {
        setError(error.message || t('doctor.error.signupFailed'));
        return;
      }
      router.replace('/doctor');
    } catch {
      setError(t('doctor.error.signupFailed'));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-8 sm:px-6">
      <motion.div
        initial={
          shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.99 }
        }
        animate={
          shouldReduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md"
      >
        <Card className="border-primary/20 bg-card/96 shadow-lg">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <CardTitle>{t('doctor.signup')}</CardTitle>
              <LanguageSwitcher />
            </div>
            <CardDescription>{t('doctor.signupBody')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="grid gap-3">
                <Label htmlFor="name">{t('doctor.name')}</Label>
                <Input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  name="name"
                  autoComplete="name"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="email">{t('doctor.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  name="email"
                  autoFocus
                  autoComplete="email"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="password">{t('doctor.password')}</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  name="password"
                  autoComplete="new-password"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="code">{t('doctor.authCode')}</Label>
                <Input
                  id="code"
                  type="text"
                  required
                  value={authCode}
                  onChange={(e) => setAuthCode(e.target.value)}
                  name="code"
                  placeholder={t('doctor.authCodePlaceholder')}
                />
              </div>
              {error ? (
                <motion.p
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                  animate={
                    shouldReduceMotion ? undefined : { opacity: 1, y: 0 }
                  }
                  role="alert"
                  aria-live="assertive"
                  className="rounded-md border border-destructive/35 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {error}
                </motion.p>
              ) : null}
              <div className="flex flex-col gap-3">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? t('doctor.creating') : t('doctor.createAccount')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => router.push('/doctor/login')}
                >
                  {t('doctor.goLogin')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
