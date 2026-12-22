'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/LanguageProvider';

type Props = Omit<ComponentProps<typeof Button>, 'value' | 'onClick'> & {
  getValue: () => string;
  label?: string;
};

export function CopyButton({ getValue, label, ...props }: Props) {
  const { t } = useLanguage();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(getValue());
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <Button type="button" variant="outline" onClick={copy} {...props}>
      {state === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">
        {state === 'copied'
          ? t('common.copied')
          : state === 'failed'
            ? t('common.copyFailed')
            : (label ?? t('common.copy'))}
      </span>
    </Button>
  );
}
