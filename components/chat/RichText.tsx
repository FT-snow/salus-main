import { Fragment, type ReactNode } from 'react';

// Covers what the assistant writes (paragraphs, lists, headings, bold, italic,
// code and links). A full Markdown stack weighs more than the rest of the app.
const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;

function inline(text: string): ReactNode {
  return text.split(INLINE).map((part, i) => {
    const key = `${i}-${part.length}`;
    if (/^(\*\*|__)[^]+\1$/.test(part)) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (/^`[^]+`$/.test(part))
      return <code key={key}>{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (link) {
      return (
        <a
          key={key}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary underline underline-offset-4"
        >
          {link[1]}
        </a>
      );
    }
    if (/^\*[^*]+\*$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
    return <Fragment key={key}>{part}</Fragment>;
  });
}

type Block = { kind: 'p' | 'h' | 'ul' | 'ol'; lines: string[] };

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | null = null;

  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      if (open?.kind === 'p') open = null;
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const kind = heading ? 'h' : bullet ? 'ul' : numbered ? 'ol' : 'p';
    const content = (heading ?? bullet ?? numbered)?.[1] ?? line;
    if (open && open.kind === kind && kind !== 'h') {
      open.lines.push(content);
    } else {
      open = { kind, lines: [content] };
      blocks.push(open);
    }
  }
  return blocks;
}

export function RichText({ children }: { children: string }) {
  return (
    <div className="grid gap-3 [overflow-wrap:anywhere]">
      {parse(children).map((block, i) => {
        const key = `${block.kind}-${i}`;
        if (block.kind === 'h') {
          return (
            <p key={key} className="font-semibold">
              {inline(block.lines[0])}
            </p>
          );
        }
        if (block.kind === 'p') {
          return (
            <p key={key} className="whitespace-pre-line">
              {inline(block.lines.join('\n'))}
            </p>
          );
        }
        const List = block.kind;
        return (
          <List
            key={key}
            className={`grid gap-1.5 pl-6 ${List === 'ul' ? 'list-disc' : 'list-decimal'}`}
          >
            {block.lines.map((line, n) => (
              <li key={`${n}-${line.length}`}>{inline(line)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
