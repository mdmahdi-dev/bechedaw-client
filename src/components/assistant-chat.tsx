"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  askAssistant,
  describeAssistantFailure,
  MAX_ASSISTANT_MESSAGE_LENGTH,
  type AssistantListing,
} from "@/lib/api";
import { AssistantListingCard } from "./assistant-listing-card";
import { ArrowRightIcon, SparklesIcon, XIcon } from "./icons";

const SUGGESTED_QUESTIONS: readonly string[] = [
  "Show me electronics available right now",
  "Any furniture in good or like-new condition?",
  "What books are currently listed?",
  "Find affordable items under $100",
];

type UserMessage = {
  readonly id: string;
  readonly role: "user";
  readonly text: string;
};

type AssistantMessage = {
  readonly id: string;
  readonly role: "assistant";
  readonly text: string;
  readonly listings: readonly AssistantListing[];
};

type ErrorMessage = {
  readonly id: string;
  readonly role: "error";
  readonly text: string;
  readonly retryable: boolean;
  readonly failedPrompt: string;
};

type ChatMessage = UserMessage | AssistantMessage | ErrorMessage;

export type AssistantChatProps = {
  /** Called when the user clicks the header close control (e.g. inside a widget). */
  readonly onClose?: () => void;
  /** Whether the chat panel is currently visible (used to focus the input safely). */
  readonly isOpen?: boolean;
};

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5" role="status" aria-live="polite">
      <span
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
        aria-hidden="true"
      >
        <SparklesIcon className="h-4 w-4" />
      </span>
      <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-500 shadow-sm">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
        </span>
        <span>Searching approved listings…</span>
      </div>
    </div>
  );
}

/**
 * Conversational shopping assistant backed by `POST /api/assistant`.
 *
 * Answers strictly from approved MongoDB listings returned by the backend
 * and renders any matched items with {@link AssistantListingCard}. Supports
 * Enter to send, Shift+Enter for a newline, retry on transient failures,
 * and client-side enforcement of the 1000-character message limit.
 */
export function AssistantChat({ onClose, isOpen = true }: AssistantChatProps) {
  const inputId = useId();
  const counterId = useId();
  const hintId = useId();

  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);

  const nextIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  const makeId = (): string => {
    nextIdRef.current += 1;
    return `assistant-msg-${nextIdRef.current}`;
  };

  // Abort any in-flight request when unmounted.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Keep the latest message or typing indicator scrolled into view without
  // scrolling ancestor containers (such as the page window).
  useEffect(() => {
    if (!isOpen) return;
    const container = logRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, isSending, isOpen]);

  // Focus the composer whenever the panel becomes visible without jumping page scroll.
  useEffect(() => {
    if (!isOpen) return;
    textareaRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // Auto-resize the textarea up to a comfortable max height.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const sendPrompt = async (rawPrompt: string, options?: { readonly retryErrorId?: string }) => {
    if (isSending) return;

    const prompt = rawPrompt.trim();
    if (!prompt || prompt.length > MAX_ASSISTANT_MESSAGE_LENGTH) {
      return;
    }

    const retryErrorId = options?.retryErrorId;

    setMessages((previous) => {
      if (retryErrorId) {
        return previous.filter((entry) => entry.id !== retryErrorId);
      }
      return [...previous, { id: makeId(), role: "user", text: prompt }];
    });

    if (!retryErrorId) {
      setDraft("");
    }

    setIsSending(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await askAssistant(prompt, controller.signal);
      if (controller.signal.aborted) return;

      setMessages((previous) => [
        ...previous,
        {
          id: makeId(),
          role: "assistant",
          text: result.reply,
          listings: result.listings,
        },
      ]);
    } catch (reason: unknown) {
      if (controller.signal.aborted) return;

      const failure = describeAssistantFailure(reason);
      setMessages((previous) => [
        ...previous,
        {
          id: makeId(),
          role: "error",
          text: failure.message,
          retryable: failure.retryable,
          failedPrompt: prompt,
        },
      ]);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendPrompt(draft);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendPrompt(draft);
    }
  };

  const handleClear = () => {
    if (isSending) return;
    setMessages([]);
    setDraft("");
    textareaRef.current?.focus();
  };

  const trimmedLength = draft.trim().length;
  const isTooLong = draft.length > MAX_ASSISTANT_MESSAGE_LENGTH;
  const canSend = !isSending && trimmedLength > 0 && !isTooLong;
  const showCounter = draft.length >= Math.floor(MAX_ASSISTANT_MESSAGE_LENGTH * 0.7);
  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden bg-white">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm"
            aria-hidden="true"
          >
            <SparklesIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-zinc-900">
              Bechedaw Assistant
            </h2>
            <p className="truncate text-xs text-zinc-500">
              AI search across approved listings
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {hasMessages && (
            <button
              type="button"
              onClick={handleClear}
              disabled={isSending}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              New chat
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Messages area */}
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="Conversation messages"
        className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto bg-zinc-50/70 px-4 py-4"
      >
        {!hasMessages && !isSending ? (
          <div className="flex h-full flex-col justify-between gap-6 py-2">
            <div className="text-center">
              <span
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"
                aria-hidden="true"
              >
                <SparklesIcon className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-base font-semibold text-zinc-900">
                What are you looking for?
              </h3>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-5 text-zinc-500">
                Describe an item, category, condition, or budget. I only recommend real approved
                listings from Bechedaw.
              </p>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Try asking
              </p>
              <div className="grid gap-2">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void sendPrompt(question)}
                    disabled={isSending}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-zinc-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{question}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => {
              if (message.role === "user") {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-emerald-600 px-3.5 py-2.5 text-sm leading-5 text-white shadow-sm">
                      {message.text}
                    </div>
                  </div>
                );
              }

              if (message.role === "error") {
                return (
                  <div key={message.id} className="flex items-start gap-2.5" role="alert">
                    <span
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"
                      aria-hidden="true"
                    >
                      <XIcon className="h-4 w-4" />
                    </span>
                    <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-5 text-red-700">
                      <p className="font-medium">{message.text}</p>
                      {message.retryable && (
                        <button
                          type="button"
                          onClick={() =>
                            void sendPrompt(message.failedPrompt, { retryErrorId: message.id })
                          }
                          disabled={isSending}
                          className="mt-2 inline-flex items-center rounded-full bg-red-600 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div key={message.id} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
                    aria-hidden="true"
                  >
                    <SparklesIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-zinc-200 bg-white px-3.5 py-2.5 text-sm leading-5 text-zinc-800 shadow-xs">
                      {message.text}
                    </div>

                    {message.listings.length > 0 && (
                      <div className="space-y-2" aria-label="Recommended listings">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                          {message.listings.length === 1
                            ? "Matching listing"
                            : `Matching listings (${message.listings.length})`}
                        </p>
                        {message.listings.map((listing) => (
                          <AssistantListingCard key={listing.id} listing={listing} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && <TypingIndicator />}
          </>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-zinc-200 bg-white px-3 pb-3 pt-2.5"
      >
        <label htmlFor={inputId} className="sr-only">
          Ask Bechedaw Assistant a question
        </label>
        <div
          className={`flex items-end gap-2 rounded-2xl border bg-zinc-50 px-3 py-2 transition focus-within:bg-white focus-within:ring-4 ${
            isTooLong
              ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/10"
              : "border-zinc-200 focus-within:border-emerald-500 focus-within:ring-emerald-500/10"
          }`}
        >
          <textarea
            ref={textareaRef}
            id={inputId}
            rows={1}
            value={draft}
            maxLength={MAX_ASSISTANT_MESSAGE_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about listings, prices, or conditions…"
            aria-invalid={isTooLong || undefined}
            aria-describedby={showCounter ? `${hintId} ${counterId}` : hintId}
            className="max-h-[120px] min-h-[24px] flex-1 resize-none bg-transparent py-1 text-sm leading-5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none"
          >
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
          <span id={hintId}>Enter to send · Shift+Enter for new line</span>
          {showCounter && (
            <span
              id={counterId}
              className={
                isTooLong || draft.length >= MAX_ASSISTANT_MESSAGE_LENGTH
                  ? "font-medium text-amber-600"
                  : "text-zinc-400"
              }
            >
              {draft.length}/{MAX_ASSISTANT_MESSAGE_LENGTH}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
