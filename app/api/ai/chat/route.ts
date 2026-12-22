import {
  streamText,
  convertToModelMessages,
  type UIMessage,
  extractReasoningMiddleware,
  wrapLanguageModel,
} from 'ai';
import { getSystemPrompt } from '@/lib/ai/prompt';
import { resolveLanguage } from '@/lib/i18n';
import { isVllmConfigured, vllm } from '@/lib/ai/vllm';

export async function POST(req: Request) {
  if (!isVllmConfigured()) {
    return Response.json(
      {
        error:
          'AI chat is not configured. Set VLLM_API_KEY and VLLM_BASE_URL in your environment.',
      },
      { status: 503 },
    );
  }

  const {
    messages,
    model,
    language,
  }: {
    messages: UIMessage[];
    model: string;
    language?: string;
  } = await req.json();

  const middleware = extractReasoningMiddleware({
    tagName: 'think',
  });

  const wrappedLanguageModel = wrapLanguageModel({
    model: vllm(model),
    middleware: middleware,
  });

  const selectedLanguage = resolveLanguage(language);

  const result = streamText({
    model: wrappedLanguageModel,
    messages: convertToModelMessages(messages),
    system: getSystemPrompt(selectedLanguage),
  });

  return result.toUIMessageStreamResponse({
    sendReasoning: true,
  });
}
