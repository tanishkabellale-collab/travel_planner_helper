'use client'

import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { ArrowUp, RotateCcw, Sparkles } from 'lucide-react'
import { AssistantReplyView } from '@/components/assistant/reply-view'
import { useRegion } from '@/components/region-provider'
import { ASSISTANT_INTRO, getAssistantReply } from '@/lib/assistant'
import { SUGGESTED_PROMPTS } from '@/lib/accessibility'
import type { AssistantReply, ChatMessage } from '@/lib/types'
import { cn } from '@/lib/utils'

export interface AssistantSeed {
  prompt: string
  nonce: number
  placeSlug?: string
}

function makeReplyMessage(reply: AssistantReply): ChatMessage {
  return {
    id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    reply,
  }
}

export function AssistantChat({
  contextPlaceSlug,
  seed,
  variant = 'panel',
  className,
  onResetAvailable,
  store,
}: {
  contextPlaceSlug?: string
  seed?: AssistantSeed
  variant?: 'panel' | 'page'
  className?: string
  onResetAvailable?: boolean
  /** Pass messages from the parent so closing a panel does not erase them. */
  store?: [ChatMessage[], Dispatch<SetStateAction<ChatMessage[]>>]
}) {
  const own = useState<ChatMessage[]>([])
  const [messages, setMessages] = store ?? own
  const { activeDestinationState } = useRegion()
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  async function requestAssistantReply(prompt: string): Promise<AssistantReply> {
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          region: activeDestinationState,
          placeSlug: contextPlaceSlug,
        }),
      })
      const data = (await response.json()) as { ok?: boolean; reply?: AssistantReply; error?: string }
      if (response.ok && data.ok && data.reply) {
        return data.reply
      }
      return {
        answer: data.error ?? 'The assistant could not process that request.',
        disclaimer: 'Please try rephrasing your travel question.',
      }
    } catch {
      return getAssistantReply(prompt, { placeSlug: contextPlaceSlug })
    }
  }

  async function send(text: string) {
    const prompt = text.trim()
    if (!prompt || thinking) return
    setInput('')
    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: 'user', text: prompt },
    ])
    setThinking(true)
    const reply = await requestAssistantReply(prompt)
    setMessages((current) => [...current, makeReplyMessage(reply)])
    setThinking(false)
  }

  useEffect(() => {
    if (!seed?.prompt) return
    const seedId = `seed-${seed.nonce}`
    const prompt = seed.prompt
    if (messages.some((message) => message.id === `assistant-${seedId}`)) return
    setMessages((current) =>
      current.some((message) => message.id === seedId)
        ? current
        : [...current, { id: seedId, role: 'user', text: prompt }],
    )
    let cancelled = false
    // Shows the typing indicator for a prompt sent from outside this component.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThinking(true)
    void requestAssistantReply(prompt).then((reply) => {
      if (cancelled) return
      const replyId = `assistant-${seedId}`
      setMessages((current) =>
        current.some((message) => message.id === replyId)
          ? current
          : [
              ...current,
              {
                id: replyId,
                role: 'assistant',
                reply,
              },
            ],
      )
      setThinking(false)
    })
    return () => {
      cancelled = true
    }
    // The seed nonce identifies one request; each new nonce starts a new answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.nonce])

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, thinking])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send(input)
  }

  const compact = variant === 'panel'

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div
        ref={scrollRef}
        className="scroll-slim min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-leaf/60 p-3.5">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-forest text-ivory">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm leading-relaxed font-medium text-forest-deep">
                  Tell Travelerly what you need. Our assistant can help compare available accessibility
                  information and suggest suitable options.
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{ASSISTANT_INTRO}</p>
              </div>
            </div>

            <p className="mt-5 flex items-center gap-1.5 text-xs font-bold tracking-[0.16em] text-forest uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" /> Try these prompts
            </p>
            <ul className="mt-2 space-y-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <li key={prompt}>
                  <button
                    type="button"
                    onClick={() => send(prompt)}
                    className="flex w-full items-center gap-2 rounded-xl border border-border/80 bg-background px-3 py-2.5 text-left text-[13px] font-medium text-ink transition hover:border-forest/30 hover:bg-leaf/60"
                  >
                    <Sparkles className="size-3.5 shrink-0 text-gold-deep" aria-hidden="true" />
                    {prompt}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((message) =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-forest px-3.5 py-2.5 text-sm leading-relaxed text-ivory">
                {message.text}
              </p>
            </div>
          ) : (
            <div
              key={message.id}
              className="animate-fade-in rounded-2xl border border-border/80 bg-background/80 p-3.5"
            >
              {message.reply && <AssistantReplyView reply={message.reply} />}
            </div>
          ),
        )}

        {thinking && (
          <div className="flex items-center gap-2 rounded-2xl border border-border/80 bg-background/80 px-3.5 py-3">
            <span className="grid size-7 place-items-center rounded-full bg-forest text-ivory">
              <Sparkles className="size-3.5" aria-hidden="true" />
            </span>
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="typing-dot size-1.5 rounded-full bg-forest" />
              <span className="typing-dot size-1.5 rounded-full bg-forest [animation-delay:0.15s]" />
              <span className="typing-dot size-1.5 rounded-full bg-forest [animation-delay:0.3s]" />
            </span>
            <span className="sr-only">Assistant is composing a response</span>
          </div>
        )}
      </div>

      {messages.length > 0 && onResetAvailable && (
        <div className="flex items-center justify-between gap-2 px-4 pb-1">
          <p className="text-xs text-muted-foreground">Demo answers · sample records only</p>
          <button
            type="button"
            onClick={() => {
              setThinking(false)
              setMessages([])
            }}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-forest transition hover:bg-leaf"
          >
            <RotateCcw className="size-3" aria-hidden="true" /> Start over
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="border-t border-border/70 bg-card p-3">
        <div className="flex items-center gap-2 rounded-full border border-border bg-background py-1.5 pr-1.5 pl-4 focus-within:border-forest/50 focus-within:ring-3 focus-within:ring-ring/20">
          <label htmlFor={`assistant-input-${variant}`} className="sr-only">
            Ask the accessibility assistant
          </label>
          <input
            id={`assistant-input-${variant}`}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about step-free access, lifts or quiet spaces…"
            className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted-foreground/85"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            aria-label="Send message"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-ivory transition hover:bg-forest-deep disabled:opacity-40"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 px-2 text-center text-xs leading-relaxed text-muted-foreground">
          Mock demo assistant · no live AI service is connected
        </p>
      </form>
    </div>
  )
}
