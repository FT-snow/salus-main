'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AuthField,
  DoctorAuthForm,
  PasswordField,
} from '@/components/DoctorAuthForm';
import { useLanguage } from '@/components/LanguageProvider';
import { authClient } from '@/lib/auth-client';

export default function DoctorLoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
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
    setIsLoading(true);
    setError(null);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (error) {
        setError(t('doctor.error.loginFailed'));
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
    <DoctorAuthForm
      title={t('doctor.login')}
      body={t('doctor.loginBody')}
      submitLabel={t('doctor.loginCta')}
      busyLabel={t('doctor.loggingIn')}
      busy={isLoading}
      error={error}
      onSubmit={onSubmit}
      otherHref="/doctor/signup"
      otherLabel={t('doctor.toSignup')}
    >
      <AuthField
        id="email"
        type="email"
        label={t('doctor.email')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
      />
      <PasswordField
        id="password"
        label={t('doctor.password')}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
      />
    </DoctorAuthForm>
  );
}
