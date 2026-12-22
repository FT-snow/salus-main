'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getTuiCommand, hasPublicTuiRelay } from '@/lib/tui-command';
import { useLanguage } from '@/components/LanguageProvider';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
};

export function TuiFallbackDialog({ open, onOpenChange, sessionId }: Props) {
  const { t } = useLanguage();
  const tuiCommand = getTuiCommand(sessionId);
  const publicRelayAvailable = hasPublicTuiRelay();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('tui.title')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {publicRelayAvailable ? t('tui.publicRelay') : t('tui.noRelay')}
          </p>
          <div className="flex items-center gap-2">
            <Input readOnly value={tuiCommand} className="font-mono" />
            <Button onClick={() => navigator.clipboard.writeText(tuiCommand)}>
              {t('common.copy')}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {t('tui.opensSecure', { sessionId })}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
