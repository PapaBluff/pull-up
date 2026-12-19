'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import PullUpChatThread from '@/components/PullUpChatThread'

interface ConversationRow {
  id: string
  participant_one: string
  participant_two: string
  booking_id: string | null
  event_id: string | null
  last_message_at: string
}

interface EventMeta {
  id: string
  title: string
  city: string | null
  creator_id: string | null
  max_spots: number | null
}

interface EventRsvpRow {
  id: string
  event_id: string
  guest_id: string
  status: 'pending' | 'approved' | 'declined'
}

interface InboxThread {
  id: string
  otherUserId: string
  otherUserName: string
  otherUsername: string | null
  bookingId: string | null
  eventId: string | null
  contextLabel: string
  lastMessageAt: string
  lastPreview: string
}

export default function MessagesInboxPage() {
  const supabase = useMemo(() => createClient(), [])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [threads, setThreads] = useState<InboxThread[]>([])
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null)
  const [eventMetaMap, setEventMetaMap] = useState<Record<string, EventMeta>>({})
  const [eventRsvps, setEventRsvps] = useState<EventRsvpRow[]>([])
  const [updatingRsvp, setUpdatingRsvp] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadInbox() {
      setLoading(true)
      setError(null)

      const { data: authData } = await supabase.auth.getUser()
      const uid = authData.user?.id ?? null
      if (!active) return

      setCurrentUserId(uid)
      if (!uid) {
        setLoading(false)
        return
      }

      const { data: convs, error: convErr } = await supabase
        .from('conversations')
        .select('id, participant_one, participant_two, booking_id, event_id, last_message_at')
        .or(`participant_one.eq.${uid},participant_two.eq.${uid}`)
        .order('last_message_at', { ascending: false })

      if (!active) return
      if (convErr) {
        setError(convErr.message)
        setLoading(false)
        return
      }

      const rows = (convs || []) as ConversationRow[]
      if (rows.length === 0) {
        setThreads([])
        setLoading(false)
        return
      }

      const otherIds = Array.from(
        new Set(rows.map((c) => (c.participant_one === uid ? c.participant_two : c.participant_one)))
      )
      const bookingIds = Array.from(new Set(rows.map((c) => c.booking_id).filter(Boolean))) as string[]
      const eventIds = Array.from(new Set(rows.map((c) => c.event_id).filter(Boolean))) as string[]
      const convIds = rows.map((c) => c.id)

      const [profilesRes, bookingsRes, eventsRes, rsvpsRes, messagesRes] = await Promise.all([
        otherIds.length
          ? supabase.from('profiles').select('id, full_name, username').in('id', otherIds)
          : Promise.resolve({ data: [] }),
        bookingIds.length
          ? supabase.from('bookings').select('id, venue_name, event_address').in('id', bookingIds)
          : Promise.resolve({ data: [] }),
        eventIds.length
          ? supabase
              .from('dispatch_events')
              .select('id, title, city, creator_id, max_spots')
              .in('id', eventIds)
          : Promise.resolve({ data: [] }),
        eventIds.length
          ? supabase
              .from('event_rsvps')
              .select('id, event_id, guest_id, status')
              .in('event_id', eventIds)
          : Promise.resolve({ data: [] }),
        supabase
          .from('messages')
          .select('conversation_id, body, created_at')
          .in('conversation_id', convIds)
          .order('created_at', { ascending: false })
          .limit(200),
      ])

      if (!active) return

      const profileMap = new Map(
        (profilesRes.data || []).map((p: { id: string; full_name: string | null; username: string | null }) => [p.id, p])
      )
      const bookingMap = new Map(
        (bookingsRes.data || []).map((b: { id: string; venue_name: string | null; event_address: string | null }) => [b.id, b])
      )
      const nextEventMeta: Record<string, EventMeta> = {}
      for (const e of (eventsRes.data || []) as EventMeta[]) {
        nextEventMeta[e.id] = e
      }
      setEventMetaMap(nextEventMeta)
      setEventRsvps((rsvpsRes.data || []) as EventRsvpRow[])

      const latestMsgMap = new Map<string, string>()
      for (const m of (messagesRes.data || []) as { conversation_id: string; body: string }[]) {
        if (!latestMsgMap.has(m.conversation_id)) {
          latestMsgMap.set(m.conversation_id, m.body)
        }
      }

      const built: InboxThread[] = rows.map((row) => {
        const otherId = row.participant_one === uid ? row.participant_two : row.participant_one
        const prof = profileMap.get(otherId)
        const otherName = prof?.full_name || prof?.username || 'Member'

        let contextLabel = 'Direct thread'
        if (row.booking_id) {
          const b = bookingMap.get(row.booking_id)
          contextLabel =
            b?.venue_name ||
            b?.event_address ||
            `Booking #${row.booking_id.slice(0, 8).toUpperCase()}`
        } else if (row.event_id) {
          const ev = nextEventMeta[row.event_id]
          contextLabel = ev ? (ev.city ? `${ev.title} · ${ev.city}` : ev.title) : 'Event thread'
        }

        return {
          id: row.id,
          otherUserId: otherId,
          otherUserName: otherName,
          otherUsername: prof?.username || null,
          bookingId: row.booking_id,
          eventId: row.event_id,
          contextLabel,
          lastMessageAt: row.last_message_at,
          lastPreview: latestMsgMap.get(row.id) || 'No messages yet',
        }
      })

      setThreads(built)
      setSelectedThreadId((prev) => prev || built[0]?.id || null)
      setLoading(false)
    }

    loadInbox()
    return () => {
      active = false
    }
  }, [supabase])

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || null
  const activeEvent = selectedThread?.eventId ? eventMetaMap[selectedThread.eventId] : null
  const isHostForThread = Boolean(activeEvent && currentUserId && activeEvent.creator_id === currentUserId)

  const approvedForEvent = activeEvent
    ? eventRsvps.filter((r) => r.event_id === activeEvent.id && r.status === 'approved').length
    : 0
  const guestRsvp =
    activeEvent && selectedThread
      ? eventRsvps.find(
          (r) => r.event_id === activeEvent.id && r.guest_id === selectedThread.otherUserId
        ) || null
      : null

  async function handleSetRsvpStatus(nextStatus: 'approved' | 'declined') {
    if (!activeEvent || !selectedThread || updatingRsvp) return
    setUpdatingRsvp(true)
    setError(null)

    if (guestRsvp) {
      const { data, error: updErr } = await supabase
        .from('event_rsvps')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', guestRsvp.id)
        .select('id, event_id, guest_id, status')
        .single()

      if (updErr) {
        setError(updErr.message)
      } else if (data) {
        setEventRsvps((prev) => prev.map((r) => (r.id === data.id ? (data as EventRsvpRow) : r)))
      }
    } else {
      const { data, error: insErr } = await supabase
        .from('event_rsvps')
        .insert({
          event_id: activeEvent.id,
          guest_id: selectedThread.otherUserId,
          status: nextStatus,
        })
        .select('id, event_id, guest_id, status')
        .single()

      if (insErr) {
        setError(insErr.message)
      } else if (data) {
        setEventRsvps((prev) => [...prev, data as EventRsvpRow])
      }
    }

    if (nextStatus === 'approved') {
      fetch('/api/rsvps/notify-approved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: activeEvent.id,
          guestId: selectedThread.otherUserId,
        }),
      }).catch(() => {})
    }

    setUpdatingRsvp(false)
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Messages</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Live coordination for your active bookings and local plans.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-neutral-400">
            <Link href="/dashboard" className="hover:text-white transition">
              Bookings
            </Link>
            <Link href="/" className="hover:text-white transition">
              Explore
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-800 bg-red-950/60 px-4 py-3 text-xs font-semibold text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border border-neutral-800 bg-neutral-950 p-8 text-sm text-neutral-400">
            Loading conversations...
          </div>
        ) : !currentUserId ? (
          <div className="rounded-3xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
            <p className="text-sm text-neutral-300">Sign in to view your messages.</p>
            <Link
              href="/login"
              className="inline-block rounded-xl bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
            >
              Sign in
            </Link>
          </div>
        ) : threads.length === 0 ? (
          <div className="rounded-3xl border border-neutral-800 bg-neutral-950 p-8 space-y-3">
            <p className="text-base font-bold text-white">No conversations yet</p>
            <p className="text-sm text-neutral-400">
              Once you book someone or message an event host, your live threads appear here.
            </p>
            <Link
              href="/"
              className="inline-block rounded-xl border border-neutral-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
            >
              Browse PULL UP
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[320px_1fr]">
            {/* Left Rail: Conversation List */}
            <aside className="rounded-3xl border border-neutral-800 bg-neutral-950 p-3 space-y-1.5 self-start">
              {threads.map((thread) => {
                const active = thread.id === selectedThread?.id
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setSelectedThreadId(thread.id)}
                    className={`w-full text-left rounded-2xl p-3.5 transition cursor-pointer border ${
                      active
                        ? 'bg-neutral-900 border-white/40'
                        : 'bg-transparent border-transparent hover:bg-neutral-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white truncate">
                        {thread.otherUserName}
                      </span>
                      <span className="text-[10px] text-neutral-500 shrink-0">
                        {new Date(thread.lastMessageAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-neutral-400 truncate mt-0.5">
                      {thread.contextLabel}
                    </p>
                    <p className="text-xs text-neutral-300 truncate mt-1.5">
                      {thread.lastPreview}
                    </p>
                  </button>
                )
              })}
            </aside>

            {/* Main Workspace: Active Live Thread */}
            <div className="space-y-3">
              {selectedThread && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <span className="text-xs text-neutral-400">
                      Context: <strong className="text-white">{selectedThread.contextLabel}</strong>
                    </span>
                    <div className="flex items-center gap-3">
                      {selectedThread.eventId && (
                        <Link
                          href={`/e/${selectedThread.eventId}`}
                          className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                        >
                          Share flyer →
                        </Link>
                      )}
                      {selectedThread.bookingId && (
                        <Link
                          href={`/dashboard/booking/${selectedThread.bookingId}`}
                          className="text-xs font-bold text-white underline underline-offset-4 hover:text-neutral-300"
                        >
                          Open booking →
                        </Link>
                      )}
                    </div>
                  </div>

                  {isHostForThread && activeEvent && (
                    <div className="rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-white">
                          Host Spot Control ·{' '}
                          <span className="text-emerald-400">
                            {activeEvent.max_spots
                              ? `${approvedForEvent} / ${activeEvent.max_spots} spots filled`
                              : `${approvedForEvent} approved`}
                          </span>
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          {guestRsvp?.status === 'approved'
                            ? `${selectedThread.otherUserName} has a confirmed spot.`
                            : guestRsvp?.status === 'declined'
                            ? `${selectedThread.otherUserName} was declined.`
                            : `Confirm ${selectedThread.otherUserName}'s spot for this pull up.`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetRsvpStatus('approved')}
                          disabled={
                            updatingRsvp ||
                            guestRsvp?.status === 'approved' ||
                            Boolean(
                              activeEvent.max_spots && approvedForEvent >= activeEvent.max_spots
                            )
                          }
                          className="rounded-xl bg-white px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer disabled:opacity-40"
                        >
                          {guestRsvp?.status === 'approved'
                            ? '✓ Spot Approved'
                            : activeEvent.max_spots && approvedForEvent >= activeEvent.max_spots
                            ? 'Event Full'
                            : 'Approve Spot'}
                        </button>
                        {guestRsvp?.status !== 'declined' && (
                          <button
                            type="button"
                            onClick={() => handleSetRsvpStatus('declined')}
                            disabled={updatingRsvp}
                            className="rounded-xl border border-neutral-800 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400 hover:border-rose-800 hover:text-rose-400 transition cursor-pointer disabled:opacity-40"
                          >
                            Decline
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <PullUpChatThread
                    key={selectedThread.id}
                    currentUserId={currentUserId}
                    otherUserId={selectedThread.otherUserId}
                    otherUserName={selectedThread.otherUserName}
                    bookingId={selectedThread.bookingId}
                    eventId={selectedThread.eventId}
                    contextLabel={selectedThread.contextLabel}
                  />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
