'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface BookingRow {
  id: string
  buyer_id: string | null
  creator_id: string | null
  status: string | null
  amount: number | string | null
  total_amount: number | string | null
  creator_payout: number | string | null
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
  created_at?: string
}

export default function DashboardPage() {
  const [userId, setUserId] = useState<string | null>(null)
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDispatch() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      setUserId(user.id)

      const [{ data: bookingData }, { data: notifData }] = await Promise.all([
        supabase
          .from('bookings')
          .select(
            'id, buyer_id, creator_id, status, amount, total_amount, creator_payout, event_address, venue_name, scheduled_at, arrival_status, payout_status, created_at'
          )
          .or(`creator_id.eq.${user.id},buyer_id.eq.${user.id}`)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase.from('notifications').select('*').limit(20),
      ])

      if (bookingData) setBookings(bookingData)
      if (notifData) setNotifications(notifData)
      setLoading(false)
    }

    loadDispatch()
  }, [])

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              Operations Board
            </p>
            <h1 className="mt-1 text-3xl font-black uppercase tracking-tight">
              Dispatch & Bookings
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/profile"
              className="rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
            >
              Edit Profile & Rate
            </Link>
            <Link
              href="/search"
              className="rounded-xl bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
            >
              Find People
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-sm text-neutral-400">
            Loading dispatch activity...
          </div>
        ) : !userId ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
            <h2 className="text-lg font-bold">Sign in to view your dispatch queue</h2>
            <p className="text-sm text-neutral-400">
              Sign in with your account to see bookings and dispatch alerts tied to your user ID.
            </p>
            <Link
              href="/login"
              className="inline-block rounded-xl bg-white px-5 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
            >
              Log In
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <section className="lg:col-span-7 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Dispatch Bookings ({bookings.length})
              </h2>

              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
                  <p className="text-sm font-bold text-white">No dispatch bookings yet</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    No rows in bookings matched user ID {userId}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => {
                    const displayAmount = Number(b.total_amount ?? b.amount ?? 0)
                    return (
                      <Link
                        key={b.id}
                        href={`/dashboard/booking/${b.id}`}
                        className="block rounded-2xl border border-neutral-800 bg-neutral-950 p-5 hover:border-neutral-600 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                            {b.status || 'pending'}
                            {b.arrival_status ? ` · ${b.arrival_status}` : ''}
                          </span>
                          <span className="text-sm font-extrabold text-white">
                            ${displayAmount.toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-base font-bold text-white">
                          {b.venue_name || b.event_address || 'Location TBD'}
                        </p>
                        {b.venue_name && b.event_address && (
                          <p className="mt-0.5 text-xs text-neutral-400">{b.event_address}</p>
                        )}
                        {b.scheduled_at && (
                          <p className="mt-1 text-xs text-neutral-400">
                            Scheduled: {new Date(b.scheduled_at).toLocaleString()}
                          </p>
                        )}
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Dispatch Alerts ({notifications.length})
              </h2>

              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
                  <p className="text-sm font-bold text-white">No dispatch alerts yet</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    No notification rows returned for this session yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4"
                    >
                      <p className="text-sm font-bold text-white">
                        {n.title || 'Dispatch Alert'}
                      </p>
                      {(n.body || n.message) && (
                        <p className="mt-1 text-xs text-neutral-400">
                          {n.body || n.message}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}