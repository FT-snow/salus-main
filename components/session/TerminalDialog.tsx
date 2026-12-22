'use client';

import { CopyButton } from '@/components/CopyButton';
import { Modal } from '@/components/Modal';
import { useLanguage } from '@/components/LanguageProvider';
import { getTuiCommand, hasPublicTuiRelay } from '@/lib/tui-command';

type Props = {
  open: boolean;
  onClose: () => void;
  sessionId: string;
};

export function TerminalDialog({ open, onClose, sessionId }: Props) {
  const { t } = useLanguage();
  const command = getTuiCommand(sessionId);
  const hasRelay = hasPublicTuiRelay();

  const commandBlock = (
    <div className="grid gap-3">
      <pre className="whitespace-pre-wrap rounded-md bg-night p-4 text-sm text-white [overflow-wrap:anywhere]">
        <code>{command}</code>
      </pre>
      <p>{t('tui.warning')}</p>
      <CopyButton className="justify-self-start" getValue={() => command} />
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title={t('tui.title')}>
      <p>{hasRelay ? t('tui.publicRelay') : t('tui.noRelay')}</p>
      {hasRelay ? (
        commandBlock
      ) : (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary underline underline-offset-4">
            {t('tui.show')}
          </summary>
          <div className="mt-2">{commandBlock}</div>
        </details>
      )}
      <button
        type="button"
        onClick={onClose}
        className="min-h-11 cursor-pointer justify-self-end rounded-md px-4 font-semibold hover:bg-secondary"
      >
        {t('common.close')}
      </button>
    </Modal>
  );
}
