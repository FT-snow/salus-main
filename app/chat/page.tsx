'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import { Message, MessageContent } from '@/components/ai-elements/message';
import {
  PromptInput,
  PromptInputBody,
  type PromptInputMessage,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from '@/components/ai-elements/prompt-input';
import { Action, Actions } from '@/components/ai-elements/actions';
import { Response } from '@/components/ai-elements/response';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CopyIcon, Plus, RefreshCcwIcon } from 'lucide-react';
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from '@/components/ai-elements/sources';
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ai-elements/reasoning';
import { Loader } from '@/components/ai-elements/loader';
import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion';
import { useLanguage } from '@/components/LanguageProvider';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const DEFAULT_MODEL =
  process.env.NEXT_PUBLIC_AI_MODEL || 'meta-llama/llama-3.1-8b-instruct';
const AVAILABLE_MODELS: Array<{ id: string; label: string }> = [
  { id: DEFAULT_MODEL, label: 'YBot 1' },
  { id: 'openai/gpt-4o-mini', label: 'YBot 2' },
];

type ChatPart = {
  type: string;
  text?: string;
  url?: string;
};

function ChatPageContent({ onNewChat }: { onNewChat: () => void }) {
  const { t, lang } = useLanguage();
  const [input, setInput] = useState('');
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = useMemo(
    () => (searchParams.get('role') === 'doctor' ? 'doctor' : 'patient'),
    [searchParams],
  );

  const { messages, sendMessage, status, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: '/api/ai/chat' }),
  });

  useEffect(() => {
    const sessionFromParams = searchParams.get('sessionId');
    if (sessionFromParams) {
      setSessionId(sessionFromParams);
      return;
    }

    const referrer = document.referrer;
    const waitingRoomMatch = referrer.match(/\/session\/([^/]+)\/waiting/);
    if (waitingRoomMatch) {
      setSessionId(waitingRoomMatch[1]);
    }
  }, [searchParams]);

  const suggestions = [
    t('chat.suggestion.1'),
    t('chat.suggestion.2'),
    t('chat.suggestion.3'),
    t('chat.suggestion.4'),
  ];

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    if (!hasText) return;

    sendMessage(
      {
        text: message.text as string,
      },
      {
        body: { model, language: lang },
      },
    );
    setInput('');
  };

  const handleBackToWaitingRoom = () => {
    if (sessionId) {
      router.push(`/session/${sessionId}/waiting?role=${role}&lang=${lang}`);
      return;
    }
    router.back();
  };

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="relative mx-auto h-dvh max-w-5xl p-3 sm:p-6"
    >
      <div className="flex h-full flex-col">
        <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
          <div className="flex items-center gap-3">
            <motion.div
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToWaitingRoom}
                className="flex items-center gap-2 border border-primary/20 bg-background/70"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('chat.backWaiting')}
              </Button>
            </motion.div>
            <LanguageSwitcher />
          </div>
          <motion.div
            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
          >
            <Button
              variant="default"
              size="sm"
              onClick={onNewChat}
              className="flex items-center gap-2 salus-glow-border"
            >
              <Plus className="h-4 w-4" />
              {t('chat.new')}
            </Button>
          </motion.div>
        </div>

        <Conversation className="h-full rounded-xl border border-primary/20 bg-card/95 shadow-md">
          <ConversationContent>
            <AnimatePresence initial={false} mode="popLayout">
              {messages.map((message) => {
                const parts = message.parts as Array<ChatPart>;
                const sourceParts = parts.filter(
                  (part) => part.type === 'source-url' && Boolean(part.url),
                );

                return (
                  <motion.div
                    key={message.id}
                    layout
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, y: 10, scale: 0.995 }
                    }
                    animate={
                      shouldReduceMotion
                        ? undefined
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    exit={
                      shouldReduceMotion ? undefined : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.2 }}
                    className="mb-3"
                  >
                    {message.role === 'assistant' && sourceParts.length > 0 ? (
                      <Sources>
                        <SourcesTrigger count={sourceParts.length} />
                        {sourceParts.map((part, i) => (
                          <SourcesContent key={`${message.id}-${i}`}>
                            <Source
                              href={part.url as string}
                              title={part.url as string}
                            />
                          </SourcesContent>
                        ))}
                      </Sources>
                    ) : null}

                    {parts.map((part, i) => {
                      if (part.type === 'text') {
                        return (
                          <div key={`${message.id}-${i}`}>
                            <Message from={message.role}>
                              <MessageContent>
                                <Response>{part.text}</Response>
                              </MessageContent>
                            </Message>
                            {message.role === 'assistant' &&
                            message.id === messages.at(-1)?.id ? (
                              <Actions className="mt-2">
                                <Action
                                  onClick={() => regenerate()}
                                  label={t('chat.retry')}
                                >
                                  <RefreshCcwIcon className="size-3" />
                                </Action>
                                <Action
                                  onClick={() =>
                                    navigator.clipboard.writeText(
                                      part.text || '',
                                    )
                                  }
                                  label={t('chat.copy')}
                                >
                                  <CopyIcon className="size-3" />
                                </Action>
                              </Actions>
                            ) : null}
                          </div>
                        );
                      }

                      if (part.type === 'reasoning') {
                        return (
                          <Reasoning
                            key={`${message.id}-${i}`}
                            className="w-full"
                            isStreaming={
                              status === 'streaming' &&
                              i === parts.length - 1 &&
                              message.id === messages.at(-1)?.id
                            }
                          >
                            <ReasoningTrigger />
                            <ReasoningContent>
                              {part.text ?? ''}
                            </ReasoningContent>
                          </Reasoning>
                        );
                      }

                      return null;
                    })}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {status === 'submitted' ? <Loader /> : null}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <div className="mb-2 mt-3 rounded-md border border-primary/15 bg-secondary/30 p-2">
          <Suggestions>
            {suggestions.map((s) => (
              <motion.div
                key={s}
                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
              >
                <Suggestion
                  suggestion={s}
                  onClick={(sugg) => sendMessage({ text: sugg })}
                />
              </motion.div>
            ))}
          </Suggestions>
        </div>

        <PromptInput
          onSubmit={handleSubmit}
          className="mt-1 border border-primary/15 bg-card/95"
        >
          <PromptInputBody>
            <PromptInputTextarea
              onChange={(e) => setInput(e.target.value)}
              value={input}
            />
          </PromptInputBody>
          <PromptInputToolbar>
            <PromptInputTools>
              <PromptInputModelSelect
                onValueChange={(v) => setModel(v)}
                value={model}
              >
                <PromptInputModelSelectTrigger>
                  <PromptInputModelSelectValue />
                </PromptInputModelSelectTrigger>
                <PromptInputModelSelectContent>
                  {AVAILABLE_MODELS.map((modelOption) => (
                    <PromptInputModelSelectItem
                      key={modelOption.id}
                      value={modelOption.id}
                    >
                      {modelOption.label}
                    </PromptInputModelSelectItem>
                  ))}
                </PromptInputModelSelectContent>
              </PromptInputModelSelect>
            </PromptInputTools>
            <PromptInputSubmit
              disabled={!input && status !== 'streaming'}
              status={status}
            />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </motion.div>
  );
}

function ChatPageLoading() {
  const { t } = useLanguage();

  return (
    <div className="relative mx-auto h-dvh max-w-5xl p-3 sm:p-6">
      <div className="flex h-full flex-col">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              disabled
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('chat.backWaiting')}
            </Button>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <Loader />
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [chatKey, setChatKey] = useState(0);

  const handleNewChat = () => {
    setChatKey((k) => k + 1);
  };

  return (
    <Suspense fallback={<ChatPageLoading />}>
      <div key={chatKey}>
        <ChatPageContent onNewChat={handleNewChat} />
      </div>
    </Suspense>
  );
}
