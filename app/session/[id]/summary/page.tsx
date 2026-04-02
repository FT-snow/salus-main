'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SummaryPage() {
  const params = useParams<{ id: string }>();
  const shouldReduceMotion = useReducedMotion();
  const sessionId = useMemo(
    () => (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '',
    [params],
  );

  const triageRaw =
    typeof window !== 'undefined'
      ? localStorage.getItem(`salus:session:${sessionId}:triage`)
      : null;
  const triage = triageRaw ? JSON.parse(triageRaw) : null;
  const notesRaw =
    typeof window !== 'undefined'
      ? localStorage.getItem(`salus:session:${sessionId}:notes`)
      : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="border-primary/20 bg-card/96 text-card-foreground shadow-md">
          <CardHeader>
            <CardTitle>Visit summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-primary/15 bg-secondary/35 p-3 text-sm text-muted-foreground">
              Session: {sessionId}
            </div>
            {triage ? (
              <div className="space-y-1 rounded-md border border-primary/15 bg-background/80 p-3 text-sm">
                <div>
                  <span className="font-medium">Category:</span>{' '}
                  {triage.category}
                </div>
                <div>
                  <span className="font-medium">Urgency:</span> {triage.urgency}
                </div>
                <div>
                  <span className="font-medium">Language:</span>{' '}
                  {triage.language}
                </div>
                <div>
                  <span className="font-medium">Complaint:</span>{' '}
                  {triage.symptoms}
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                No triage data found.
              </div>
            )}

            {notesRaw ? (
              <div className="space-y-1 rounded-md border border-primary/15 bg-background/80 p-3 text-sm">
                <div className="font-medium">Doctor notes</div>
                <div className="whitespace-pre-wrap text-muted-foreground">
                  {notesRaw}
                </div>
              </div>
            ) : null}

            <div className="rounded-md border border-dashed border-primary/35 bg-secondary/35 p-3 text-sm text-muted-foreground">
              AI summary will appear here after the call. This will include key
              findings, advice, and red-flags.
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => window.print()}
              >
                Print
              </Button>
              <Button className="w-full sm:w-auto" onClick={() => history.back()}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
