'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface BookingRow {
  id: string
  buyer_id: string
  creator_id: string
  location?: string | null
  venue_name?: string | null
  event_address?: string | null
  status: string
  total_amount_cents?: number | null
  amount?: number | null
  scheduled_date?: string | null
  scheduled_time?: string | null
  created_at: string
}

export default function TelemetryDashboard() {
  const supabase = createClient()
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [tab, setTab] = useState<'all' | 'incoming' | 'outgoing'>('all')
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    async function fetchBookings() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      setUserId(user.id)

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .or(`creator_id.eq.${user.id},buyer_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setBookings(data as BookingRow[])
      }
      setLoading(false)
    }

    fetchBookings()
  }, [supabase])

  async function handleConnectPayouts() {
    try {
      setConnecting(true)
      const res = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnPath: '/dashboard' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to start payout onboarding')
      window.location.href = data.url
    } catch (err: any) {
      alert(err.message)
      setConnecting(false)
    }
  }

  const filteredBookings = bookings.filter((b) => {
    if (tab === 'incoming') return b.creator_id === userId
    if (tab === 'outgoing') return b.buyer_id === userId
    return true
  })

  const incomingCount = bookings.filter((b) => b.creator_id === userId).length
  const outgoingCount = bookings.filter((b) => b.buyer_id === userId).length

  return (
    <div className="min-h-screen bg-black text-white px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-neutral-800 pb-6 mb-6 gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-emerald-400 font-semibold mb-1">
            ⚡ LIVE TELEMETRY FEED
          </div>
          <h1 className="text-3xl font-bold tracking-tight">PULL UP Operations Board</h1>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/profile"
            className="rounded-lg border border-neutral-800 bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white hover:border-neutral-600 transition"
          >
            Profile & Rate
          </Link>
          <button
            onClick={handleConnectPayouts}
            disabled={connecting}
            className="rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-black hover:bg-neutral-200 transition disabled:opacity-50"
          >
            {connecting ? 'Redirecting to Stripe...' : 'Set Up Payouts'}
          </button>
        </div>
      </div>

      {/* Two-Sided Filter Tabs */}
      <div className="flex items-center gap-2 mb-8">
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
            tab === 'all' ? 'bg-white text-black' : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
          }`}
        >
          All ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('incoming')}
          className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
            tab === 'incoming' ? 'bg-white text-black' : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
          }`}
        >
          Incoming Gigs ({incomingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('outgoing')}
          className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
            tab === 'outgoing' ? 'bg-white text-black' : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
          }`}
        >
          Booked by Me ({outgoingCount})
        </button>
      </div>

      {loading ? (
        <div className="text-neutral-500 py-12 text-center">Loading bookings...</div>
      ) : !userId ? (
        <div className="text-center py-12 space-y-4">
          <p className="text-neutral-400 text-sm">
            Log in to view your incoming gigs and booked appearances.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-xl bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-black"
          >
            Log In
          </Link>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="text-neutral-500 py-12 text-center">
          No bookings in this view yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBookings.map((booking) => {
            const isIncoming = booking.creator_id === userId
            const roleBadge = isIncoming ? 'INCOMING GIG' : 'BOOKED BY ME'
            const title = booking.venue_name || booking.location || 'PULL UP Appearance'
            const subtitle =
              booking.event_address ||
              [booking.scheduled_date, booking.scheduled_time].filter(Boolean).join(' ') ||
              'Scheduled Appearance'
            const payoutDollars =
              booking.total_amount_cents != null
                ? (booking.total_amount_cents / 100).toFixed(2)
                : Number(booking.amount || 0).toFixed(2)

            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-neutral-400">
                      #{booking.id.slice(0, 8)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase border ${
                        isIncoming
                          ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-800'
                      }`}
                    >
                      {roleBadge}
                    </span>
                  </div>

                  <h3 className="text-xl font-semibold mb-1 text-white">{title}</h3>
                  <p className="text-sm text-neutral-400 mb-6">{subtitle}</p>

                  <div className="border-t border-neutral-900 pt-4 mb-6 flex justify-between items-center text-sm">
                    <div>
                      <div className="text-xs text-neutral-500 uppercase tracking-wider">Amount</div>
                      <div className="text-lg font-semibold text-white">${payoutDollars}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-neutral-500 uppercase tracking-wider">Status</div>
                      <div className="text-xs font-mono font-bold text-amber-400 uppercase mt-0.5">
                        {booking.status}
                      </div>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/dashboard/booking/${booking.id}`}
                  className="w-full rounded-xl bg-neutral-900 border border-neutral-800 py-3 text-center text-sm font-medium text-white hover:bg-neutral-800 transition block"
                >
                  View Booking Control Panel
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}