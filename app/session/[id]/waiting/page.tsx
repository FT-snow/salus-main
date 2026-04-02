'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getTuiCommand, hasPublicTuiRelay } from '@/lib/tui-command';

export default function WaitingRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const sessionId = useMemo(
    () => (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '',
    [params],
  );

  const session = useQuery(
    api.index.getSession,
    sessionId ? { sessionId } : 'skip',
  );
  const role = useMemo(
    () => (searchParams.get('role') === 'doctor' ? 'doctor' : 'patient'),
    [searchParams],
  );

  useEffect(() => {
    if (!sessionId) return;
    if (
      session &&
      (session.status === 'claimed' || session.status === 'in_call')
    ) {
      router.push(`/session/${sessionId}?role=${role}`);
    }
  }, [session, sessionId, role, router]);

  const tuiCommand = getTuiCommand(sessionId);
  const publicRelayAvailable = hasPublicTuiRelay();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="border-primary/20 bg-card/96 text-card-foreground shadow-md">
          <CardHeader>
            <CardTitle>Waiting room</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-md border border-primary/20 bg-secondary/35 p-4">
              <p className="text-sm text-muted-foreground">Your session ID</p>
              <div className="mt-2 flex items-center gap-2">
                <Input readOnly value={sessionId} className="font-mono bg-background/80" />
                <Button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(sessionId)}
                >
                  Copy
                </Button>
              </div>
            </div>

            <div className="rounded-md border border-dashed border-primary/35 bg-background/75 p-4">
              <p className="text-sm text-muted-foreground">
                {publicRelayAvailable
                  ? 'If your connection is unstable, use our ultra-low-bandwidth TUI chat:'
                  : 'Public SSH relay is unavailable on this deployment. Run the local TUI fallback from your repo root:'}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Input readOnly value={tuiCommand} className="font-mono bg-background/80" />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigator.clipboard.writeText(tuiCommand)}
                >
                  Copy
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() =>
                  router.push(`/chat?sessionId=${sessionId}&role=${role}`)
                }
              >
                Open AI chat
              </Button>
              <Button
                className="w-full sm:w-auto"
                onClick={() => router.push(`/session/${sessionId}?role=${role}`)}
              >
                Go to call
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
