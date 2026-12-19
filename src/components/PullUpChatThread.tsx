'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface ChatMessage {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  read_at: string | null
  created_at: string
}

interface PullUpChatThreadProps {
  currentUserId: string
  otherUserId: string
  otherUserName?: string
  bookingId?: string | null
  eventId?: string | null
  contextLabel?: string
}

const QUICK_CHIPS = [
  'On my way',
  "I'm outside",
  'Where should we meet?',
  'Running 5 mins behind',
]

export default function PullUpChatThread({
  currentUserId,
  otherUserId,
  otherUserName = 'Participant',
  bookingId = null,
  eventId = null,
  contextLabel,
}: PullUpChatThreadProps) {
  const supabase = useMemo(() => createClient(), [])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!currentUserId || !otherUserId || currentUserId === otherUserId) {
      setLoading(false)
      return
    }
    if (!bookingId && !eventId) {
      setError('Chat requires a booking or event context.')
      setLoading(false)
      return
    }

    let active = true

    async function initConversation() {
      setLoading(true)
      setError(null)

      const pairFilter = `and(participant_one.eq.${currentUserId},participant_two.eq.${otherUserId}),and(participant_one.eq.${otherUserId},participant_two.eq.${currentUserId})`

      let query = supabase.from('conversations').select('id').or(pairFilter)
      if (bookingId) {
        query = query.eq('booking_id', bookingId)
      } else if (eventId) {
        query = query.eq('event_id', eventId).is('booking_id', null)
      }

      const { data: existing, error: fetchErr } = await query.maybeSingle()

      if (!active) return
      if (fetchErr) {
        setError(fetchErr.message)
        setLoading(false)
        return
      }

      let convId = existing?.id ?? null

      if (!convId) {
        const { data: created, error: insertErr } = await supabase
          .from('conversations')
          .insert({
            participant_one: currentUserId,
            participant_two: otherUserId,
            booking_id: bookingId || null,
            event_id: eventId || null,
          })
          .select('id')
          .single()

        if (!active) return
        if (insertErr) {
          setError(insertErr.message)
          setLoading(false)
          return
        }
        convId = created.id
      }

      setConversationId(convId)

      const { data: history, error: msgErr } = await supabase
        .from('messages')
        .select('id, conversation_id, sender_id, body, read_at, created_at')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true })
        .limit(100)

      if (!active) return
      if (msgErr) {
        setError(msgErr.message)
      } else if (history) {
        setMessages(history as ChatMessage[])
      
      if (conversationId) { await markIncomingRead(conversationId) }}

      setLoading(false)
    }

    initConversation()

    return () => {
      active = false
    }
  }, [supabase, currentUserId, otherUserId, bookingId, eventId])

  const markIncomingRead = async (convId: string) => {
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('messages')
      .update({ read_at: now })
      .eq('conversation_id', convId)
      .neq('sender_id', currentUserId)
      .is('read_at', null)

    if (!error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.conversation_id === convId && m.sender_id !== currentUserId && !m.read_at
            ? { ...m, read_at: now }
            : m
        )
      )
    }
  }


  useEffect(() => {
    if (!conversationId) return

    const channel = supabase
      .channel(`pullup-chat-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, conversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function sendMessage(textToSend: string) {
    const clean = textToSend.trim()
    if (!clean || !conversationId || sending) return

    setSending(true)
    setError(null)
    setDraft('')

    const { data, error: sendErr } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: currentUserId,
        body: clean,
      })
      .select('id, conversation_id, sender_id, body, read_at, created_at')
      .single()

    if (sendErr) {
      setError(sendErr.message)
      setDraft(clean)
    } else if (data) {
      const isFirstMessage = messages.length === 0
      const saved = data as ChatMessage
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]))
      if (isFirstMessage) {
        void fetch('/api/messages/notify-first', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            senderId: currentUserId,
            preview: clean,
          }),
        })
      }
    }

    setSending(false)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    sendMessage(draft)
  }

  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-neutral-900 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white">
            Direct coordination with {otherUserName}
          </h3>
          {contextLabel && (
            <p className="text-xs text-neutral-400 mt-0.5">{contextLabel}</p>
          )}
        </div>
        <span className="rounded-full border border-emerald-900 bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
          Live
        </span>
      </div>

      <div className="h-64 overflow-y-auto space-y-2.5 pr-1">
        {loading ? (
          <p className="text-xs text-neutral-500">Loading thread...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-neutral-400">
            No messages yet. Coordinate arrival spot, parking, or gear details here.
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === currentUserId
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    isMine
                      ? 'bg-white text-black font-medium'
                      : 'bg-neutral-900 text-neutral-100 border border-neutral-800'
                  }`}
                >
                  {msg.body}
                </div>
                <span className="text-[10px] text-neutral-500 mt-1 px-1">
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending || !conversationId}
            onClick={() => sendMessage(chip)}
            className="rounded-full border border-neutral-800 bg-black px-3 py-1 text-xs text-neutral-300 hover:border-neutral-600 hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {error && (
        <p className="rounded-xl border border-rose-900 bg-rose-950/50 px-3 py-2 text-xs text-rose-400">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message arrival details..."
          maxLength={2000}
          className="flex-1 rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim() || !conversationId}
          className="rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200 transition cursor-pointer disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  )
}