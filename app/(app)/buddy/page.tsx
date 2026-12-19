"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Eraser, MessageCircleHeart, Square } from "lucide-react";
import type { ChatMessage } from "@/types";
import { newId, useData } from "@/components/providers/data-provider";
import { MAX_INPUT } from "@/lib/ai/schemas";
import { friendly, postStream } from "@/lib/api-client";
import { Markdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { ErrorState, PageHeader, TypingDots } from "@/components/states";
import { cn } from "cn";

const QUICK_CHIPS = ["Explain simpler", "Give an example", "Quiz me on this"];
const CONTEXT_MESSAGES = 10;
const MAX_STORED = 200;

export default function BuddyPage() {
  const { data, update } = useData();
  const profile = data.profile!;
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailed, setLastFailed] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const partialRef = useRef("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messages = data.chat;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, streaming, pending]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const starters = [
    `Explain ${profile.subjects[0] ? `a tricky ${profile.subjects[0]} idea` : "photosynthesis"} like I'm cramming at 2am`,
    "How do I actually remember what I read?",
    "What's the difference between mitosis and meiosis?",
  ];

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || pending) return;
    if (text.length > MAX_INPUT) {
      setError(`That's a long one! Keep it under ${MAX_INPUT} characters.`);
      return;
    }
    setError(null);
    setLastFailed(null);
    const userMsg: ChatMessage = { id: newId(), role: "user", text, at: new Date().toISOString() };
    const history = [...messages, userMsg];
    update((d) => ({ ...d, chat: [...d.chat, userMsg].slice(-MAX_STORED) }));
    setInput("");
    setPending(true);
    setStreaming("");
    partialRef.current = "";

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const reply = await postStream(
        "/api/ai/buddy",
        {
          level: profile.level,
          name: profile.name,
          messages: history.slice(-CONTEXT_MESSAGES).map(({ role, text }) => ({ role, text })),
        },
        (soFar) => {
          partialRef.current = soFar;
          setStreaming(soFar);
        },
        ctrl.signal,
      );
      const modelMsg: ChatMessage = { id: newId(), role: "model", text: reply, at: new Date().toISOString() };
      update((d) => ({ ...d, chat: [...d.chat, modelMsg].slice(-MAX_STORED) }));
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        // Student pressed stop: keep whatever arrived.
        const partial = partialRef.current;
        if (partial.trim()) {
          const modelMsg: ChatMessage = {
            id: newId(),
            role: "model",
            text: `${partial}\n\n_(stopped)_`,
            at: new Date().toISOString(),
          };
          update((d) => ({ ...d, chat: [...d.chat, modelMsg].slice(-MAX_STORED) }));
        } else {
          update((d) => ({ ...d, chat: d.chat.filter((m) => m.id !== userMsg.id) }));
        }
      } else {
        // Remove the unanswered question so the history stays clean, and offer a retry.
        update((d) => ({ ...d, chat: d.chat.filter((m) => m.id !== userMsg.id) }));
        setLastFailed(text);
        setError(friendly(e));
      }
    } finally {
      setPending(false);
      setStreaming(null);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  const empty = messages.length === 0 && !pending;

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      <PageHeader
        title="Study Buddy"
        subtitle="Ask anything. Simple words first, then step by step."
        action={
          messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => update((d) => ({ ...d, chat: [] }))}
            >
              <Eraser aria-hidden /> New chat
            </Button>
          )
        }
      />

      <div className="flex flex-1 flex-col gap-4" aria-live="polite">
        {empty && (
          <div className="card-chunky fill-peach flex flex-col gap-4 p-5 md:p-6">
            <div className="flex items-center gap-3">
              <MessageCircleHeart className="size-7" aria-hidden />
              <h2 className="text-xl font-bold">Hey {profile.name}, what are we figuring out?</h2>
            </div>
            <p>Try one of these, or type your own question below.</p>
            <div className="flex flex-col gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="press min-h-11 rounded-2xl border-2 border-ink bg-paper px-4 py-2 text-left font-semibold text-ink shadow-[3px_3px_0_#1a1626]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <Bubble key={m.id} role={m.role}>
            {m.role === "model" ? <Markdown>{m.text}</Markdown> : <p className="whitespace-pre-wrap">{m.text}</p>}
          </Bubble>
        ))}

        {pending && (
          <Bubble role="model">
            {streaming ? <Markdown>{streaming}</Markdown> : <TypingDots label="Thinking it through…" />}
          </Bubble>
        )}

        {error && (
          <ErrorState
            message={error}
            onRetry={lastFailed ? () => void send(lastFailed) : undefined}
          />
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-20 z-10 mt-4 flex flex-col gap-2 bg-background pt-2 md:bottom-4">
        {messages.length > 0 && !pending && (
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Quick follow-ups">
            {QUICK_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => void send(c)}
                className="press min-h-11 shrink-0 rounded-full border-2 border-outline bg-lilac px-4 text-sm font-bold text-ink"
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <form
          className="card-flat flex items-end gap-2 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <label htmlFor="buddy-input" className="sr-only">
            Ask your study buddy
          </label>
          <textarea
            id="buddy-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={MAX_INPUT}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            placeholder="Ask anything… (Shift+Enter for a new line)"
            className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-muted-foreground"
          />
          {pending ? (
            <Button type="button" size="icon" variant="outline" aria-label="Stop reply" onClick={() => abortRef.current?.abort()}>
              <Square aria-hidden />
            </Button>
          ) : (
            <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()}>
              <ArrowUp aria-hidden className="size-5" />
            </Button>
          )}
        </form>
        {input.length > MAX_INPUT * 0.8 && (
          <p className="text-right text-xs text-muted-foreground">
            {input.length}/{MAX_INPUT}
          </p>
        )}
      </div>
    </div>
  );
}

function Bubble({ role, children }: { role: "user" | "model"; children: React.ReactNode }) {
  return (
    <div className={cn("flex", role === "user" ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[90%] rounded-3xl border-2 px-4 py-3 md:max-w-[80%]",
          role === "user"
            ? "fill-lilac rounded-br-md border-ink"
            : "rounded-bl-md border-outline bg-surface shadow-hard-sm",
        )}
      >
        <span className="sr-only">{role === "user" ? "You said:" : "Buddy said:"}</span>
        {children}
      </div>
    </div>
  );
}
