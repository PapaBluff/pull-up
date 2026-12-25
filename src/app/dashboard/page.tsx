'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface BookingRow {
  id: string
  buyer_id: string
  creator_id: string
  status: string | null
  amount: number | null
  total_amount: number | null
  creator_payout: number | null
  event_address: string | null
  venue_name: string | null
  scheduled_at: string | null
  arrival_status: string | null
  payout_status: string | null
  created_at: string
}

interface NotificationRow {
  id: string
  title?: string | null
  body?: string | null
  message?: string | null
  is_read?: boolean | null
  created_at: string
}

function formatMoney(val: number | null | undefined) {
  const num = Number(val ?? 0)
  return Number.isFinite(num) ? `$${num.toFixed(2)}` : '$0.00'
}

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), [])

  const [userId, setUserId] = useState<string | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        setUserId(null)
        setLoading(false)
        return
      }

      setUserId(user.id)

      const [{ data: bookingData }, { data: notifData }, { count: msgCount }] =
        await Promise.all([
          supabase
            .from('bookings')
            .select(
              'id, buyer_id, creator_id, status, amount, total_amount, creator_payout, event_address, venue_name, scheduled_at, arrival_status, payout_status, created_at'
            )
            .or(`buyer_id.eq.${user.id},creator_id.eq.${user.id}`)
            .order('created_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10),
          supabase
            .from('messages')
            .select('id', { count: 'exact', head: true })
            .neq('sender_id', user.id),
        ])

      if (!active) return
      if (bookingData) setBookings(bookingData as BookingRow[])
      if (notifData) setNotifications(notifData as NotificationRow[])
      setUnreadCount(msgCount ?? 0)
      setLoading(false)
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [supabase])

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-5xl px-6 py-10 space-y-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Manage your messages and bookings.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-sm text-neutral-400">
            Loading your messages and bookings...
          </div>
        ) : !userId ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
            <h2 className="text-lg font-bold">Sign in to view your dashboard</h2>
            <p className="text-sm text-neutral-400">
              Log in to check your messages and bookings.
            </p>
            <Link
              href="/login?next=%2Fdashboard"
              className="inline-block rounded-xl bg-white px-5 py-3 text-xs font-bold text-black hover:bg-neutral-200 transition"
            >
              Log In
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Messages */}
            <section className="md:col-span-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold">Messages</h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-xs font-black text-black">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-400">
                  Coordinate arrival spots, parking, and details with the people you've booked.
                </p>
              </div>

              {notifications.length > 0 && (
                <div className="space-y-2 border-t border-neutral-900 pt-4">
                  <p className="text-xs font-semibold text-neutral-400">Recent Updates</p>
                  {notifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-neutral-900 bg-black p-3 text-xs text-neutral-300"
                    >
                      {n.title && <p className="font-semibold text-white">{n.title}</p>}
                      <p className="mt-0.5 text-neutral-400">
                        {n.body || n.message || 'New activity on your account.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <Link
                href="/dashboard/messages"
                className="inline-flex items-center justify-center rounded-xl bg-white px-4 py-3 text-xs font-bold text-black hover:bg-neutral-200 transition"
              >
                Open Messages
              </Link>
            </section>

            {/* Bookings */}
            <section className="md:col-span-8 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold">Bookings</h2>
                <span className="text-xs font-semibold text-neutral-400">
                  {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
                </span>
              </div>

              {bookings.length === 0 ? (
                <div className="rounded-xl border border-neutral-900 bg-black p-6 space-y-3">
                  <p className="text-sm text-neutral-300">No bookings yet.</p>
                  <Link
                    href="/search"
                    className="inline-block rounded-lg border border-neutral-700 px-3.5 py-2 text-xs font-semibold text-white hover:border-white transition"
                  >
                    Explore People
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => {
                    const isCreator = b.creator_id === userId
                    const amount = isCreator
                      ? b.creator_payout ?? b.amount
                      : b.total_amount ?? b.amount
                    const statusLabel =
                      b.payout_status === 'released'
                        ? 'Payment Released'
                        : b.status || 'Payment Protected'

                    return (
                      <Link
                        key={b.id}
                        href={`/dashboard/booking/${b.id}`}
                        className="block rounded-xl border border-neutral-800 bg-black p-4 hover:border-neutral-600 transition"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-bold text-white truncate">
                              {b.venue_name || b.event_address || 'Pull Up Booking'}
                            </p>
                            <p className="text-xs text-neutral-400">
                              {isCreator ? 'Creator Booking' : 'Booked by You'}
                              {b.scheduled_at
                                ? ` · ${new Date(b.scheduled_at).toLocaleString()}`
                                : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <p className="text-sm font-bold text-white">
                              {formatMoney(amount)}
                            </p>
                            <span className="inline-block rounded-full border border-neutral-800 bg-neutral-950 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-300">
                              {statusLabel}
                            </span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
