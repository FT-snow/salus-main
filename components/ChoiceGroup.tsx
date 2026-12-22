'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

export type Choice<T extends string> = {
  value: T;
  label: string;
  hint?: string;
  lang?: string;
};

type Props<T extends string> = {
  name: string;
  legend: string;
  hideLegend?: boolean;
  choices: Array<Choice<T>>;
  value: T | '';
  onChange: (value: T) => void;
  error?: string;
  className?: string;
};

export function ChoiceGroup<T extends string>({
  name,
  legend,
  hideLegend,
  choices,
  value,
  onChange,
  error,
  className,
}: Props<T>) {
  const errorId = useId();

  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className="grid gap-3"
    >
      <legend
        className={cn(hideLegend ? 'sr-only' : 'mb-3 text-lg font-semibold')}
      >
        {legend}
      </legend>
      <div className={cn('grid gap-3', className)}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-14 cursor-pointer items-center gap-4 rounded-md border border-input px-4 py-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-secondary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              aria-invalid={error ? true : undefined}
              className="size-5 shrink-0 accent-primary outline-none"
            />
            <span lang={choice.lang}>
              <span className="block text-lg font-semibold leading-snug">
                {choice.label}
              </span>
              {choice.hint ? (
                <span className="block text-muted-foreground">
                  {choice.hint}
                </span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </fieldset>
  );
}

export function FieldError({
  id,
  children,
}: { id?: string; children: string }) {
  return (
    <p id={id} role="alert" className="font-semibold text-destructive">
      {children}
    </p>
  );
}
