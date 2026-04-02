const DEFAULT_CONVEX_URL = 'https://warmhearted-yak-841.convex.cloud';

function getPublicRelayHost() {
  return process.env.NEXT_PUBLIC_TUI_SSH_HOST?.trim() || null;
}

export function hasPublicTuiRelay() {
  return Boolean(getPublicRelayHost());
}

export function getTuiPublicCommand(sessionId: string) {
  const host = getPublicRelayHost();
  if (!host) return null;
  return `ssh ${host} -t ${sessionId}`;
}

export function getTuiLocalCommand(sessionId: string) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL || DEFAULT_CONVEX_URL;
  return `bun --cwd tui run build && bun --cwd tui run start -- --url ${convexUrl} -t ${sessionId}`;
}

export function getTuiCommand(sessionId: string) {
  return getTuiPublicCommand(sessionId) ?? getTuiLocalCommand(sessionId);
}
