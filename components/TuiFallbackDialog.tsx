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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
};

export function TuiFallbackDialog({ open, onOpenChange, sessionId }: Props) {
  const tuiCommand = getTuiCommand(sessionId);
  const publicRelayAvailable = hasPublicTuiRelay();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Use TUI fallback</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {publicRelayAvailable
              ? 'If video/audio is unstable, connect to our ultra-low-bandwidth terminal chat. Paste this command in your terminal:'
              : 'Public SSH relay is unavailable here. Run this local terminal command from your project root:'}
          </p>
          <div className="flex items-center gap-2">
            <Input readOnly value={tuiCommand} className="font-mono" />
            <Button onClick={() => navigator.clipboard.writeText(tuiCommand)}>
              Copy
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            This opens a secure, text-only chat for session{' '}
            <span className="font-mono text-foreground">{sessionId}</span>.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
