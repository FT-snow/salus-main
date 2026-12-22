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

export default function DoctorSignupPage() {
  const router = useRouter();
  const { t } = useLanguage();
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

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) return;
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
    <DoctorAuthForm
      title={t('doctor.signup')}
      body={t('doctor.signupBody')}
      submitLabel={t('doctor.createAccount')}
      busyLabel={t('doctor.creating')}
      busy={isLoading}
      error={error}
      onSubmit={onSubmit}
      otherHref="/doctor/login"
      otherLabel={t('doctor.toLogin')}
    >
      <AuthField
        id="name"
        type="text"
        label={t('doctor.name')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
      />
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
        hint={t('doctor.passwordHint')}
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
      />
      <AuthField
        id="code"
        type="text"
        label={t('doctor.authCode')}
        value={authCode}
        onChange={(e) => setAuthCode(e.target.value)}
        autoComplete="off"
      />
    </DoctorAuthForm>
  );
}
