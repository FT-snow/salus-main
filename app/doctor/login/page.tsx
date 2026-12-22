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

export default function DoctorLoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: session } = authClient.useSession();
  useEffect(() => {
    if (session?.user) router.replace('/doctor');
  }, [session, router]);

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
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (error) {
        setError(error.message || t('doctor.error.loginFailed'));
        return;
      }
      router.replace('/doctor');
    } catch {
      setError(t('doctor.error.loginFailed'));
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
              <CardTitle>{t('doctor.login')}</CardTitle>
              <LanguageSwitcher />
            </div>
            <CardDescription>{t('doctor.loginBody')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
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
                  autoComplete="current-password"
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
                  {isLoading ? t('doctor.loggingIn') : t('doctor.loginCta')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => router.push('/doctor/signup')}
                >
                  {t('doctor.signupCta')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
