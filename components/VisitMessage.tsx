'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { ConnectionNotice } from '@/components/ConnectionNotice';

type Props = {
  title: string;
  body?: string;
  busy?: boolean;
  children?: ReactNode;
};

export function VisitMessage({ title, body, busy, children }: Props) {
  return (
    <>
      <AppHeader />
      <ConnectionNotice />
      <main
        id="main"
        className="mx-auto grid max-w-2xl gap-5 px-4 py-16 sm:px-6"
      >
        <h1
          role={busy ? 'status' : undefined}
          className="flex items-center gap-3 text-3xl font-semibold leading-tight"
        >
          {busy ? (
            <Loader2
              className="size-7 shrink-0 animate-spin text-primary"
              aria-hidden
            />
          ) : null}
          {title}
        </h1>
        {body ? <p className="text-lg">{body}</p> : null}
        {children ? (
          <div className="flex flex-wrap gap-3">{children}</div>
        ) : null}
      </main>
    </>
  );
}
