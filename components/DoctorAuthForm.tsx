'use client';

import {
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { FieldError } from '@/components/ChoiceGroup';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type FieldProps = ComponentProps<typeof Input> & {
  id: string;
  label: string;
  hint?: string;
};

export function AuthField({ id, label, hint, ...props }: FieldProps) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <Input
        id={id}
        name={id}
        required
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, 'type'>) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <AuthField {...props} type={visible ? 'text' : 'password'} />
      <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
          className="size-5 accent-primary"
        />
        {t('doctor.showPassword')}
      </label>
    </div>
  );
}

type Props = {
  title: string;
  body: string;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  otherHref: string;
  otherLabel: string;
  children: ReactNode;
};

export function DoctorAuthForm({
  title,
  body,
  submitLabel,
  busyLabel,
  busy,
  error,
  onSubmit,
  otherHref,
  otherLabel,
  children,
}: Props) {
  const { t } = useLanguage();

  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto max-w-md px-4 pb-16 pt-10 sm:px-6">
        <h1 className="text-4xl font-semibold leading-tight">{title}</h1>
        <p className="mt-2 text-lg">{body}</p>
        <form onSubmit={onSubmit} className="mt-8 grid gap-5">
          {children}
          {error ? <FieldError>{error}</FieldError> : null}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : null}
            {busy ? busyLabel : submitLabel}
          </Button>
        </form>
        <div className="mt-6 grid justify-items-start gap-1">
          <Button asChild variant="link">
            <Link href={otherHref} className="min-h-11 px-0">
              {otherLabel}
            </Link>
          </Button>
          <Button asChild variant="link">
            <Link href="/patient" prefetch={false} className="min-h-11 px-0">
              {t('doctor.patientLink')}
            </Link>
          </Button>
        </div>
      </main>
    </>
  );
}
