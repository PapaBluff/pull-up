'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Shield, MapPin, DollarSign, Calendar, Loader2 } from 'lucide-react'

interface TalentOption {
  id: string
  full_name?: string
  username?: string
  hourly_rate?: number | null
}

function CreateBookingForm() {
  const supabase = useMemo(() => createClient(), [])
  const searchParams = useSearchParams()
  const preselectedCreatorId = searchParams.get('creatorId') || ''
  const preselectedEventTitle = searchParams.get('eventTitle') || ''

  const [creators, setCreators] = useState<TalentOption[]>([])
  const [creatorId, setCreatorId] = useState(preselectedCreatorId)
  const [venueName, setVenueName] = useState(preselectedEventTitle)
  const [eventAddress, setEventAddress] = useState('')
  const [venueLat, setVenueLat] = useState('')
  const [venueLng, setVenueLng] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [creatorPayout, setCreatorPayout] = useState('500')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadTalent() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      let query = supabase
        .from('profiles')
        .select('id, full_name, username, hourly_rate')
        .limit(50)

      if (user?.id) {
        query = query.neq('id', user.id)
      }

      const { data } = await query

      if (data && data.length > 0) {
        setCreators(data)
        const matched = data.find((c) => c.id === preselectedCreatorId)
        const activeCreator = matched || data[0]
        setCreatorId(activeCreator.id)
        setCreatorPayout(String(Number(activeCreator.hourly_rate || 0)))
      }
    }
    loadTalent()
  }, [supabase, preselectedCreatorId])

  const payoutNum = Number(creatorPayout || 0)
  const platformFee = Math.round(payoutNum * 0.15 * 100) / 100
  const totalDue = payoutNum + platformFee

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      const res = await fetch('/api/bookings/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          creatorId,
          mode: scheduledAt ? 'schedule' : 'now',
          venueName,
          eventAddress,
          eventLat: venueLat.trim() || null,
          eventLng: venueLng.trim() || null,
          scheduledAt: scheduledAt || null,
          creatorPayout: payoutNum,
          hours: 1,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate escrow checkout.')
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      } else if (data.bookingId) {
        window.location.href = `/dashboard/booking/${data.bookingId}`
      } else {
        window.location.href = '/dashboard'
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to initiate escrow checkout.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-black px-4 py-12 text-white">
      <div className="mx-auto max-w-xl space-y-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Escrow-Protected Booking
          </span>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Book a PULL UP</h1>
          <p className="mt-1 text-xs text-neutral-400">
            Funds are held securely in escrow until GPS telemetry or your 4-digit PIN verifies arrival.
          </p>
        </div>

        <form onSubmit={handleCheckout} className="space-y-5 rounded-3xl border border-neutral-800 bg-neutral-950 p-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Select Talent
            </label>
            <select
              value={creatorId}
              onChange={(e) => {
                const nextId = e.target.value
                setCreatorId(nextId)
                const selected = creators.find((c) => c.id === nextId)
                if (selected?.hourly_rate) {
                  setCreatorPayout(String(selected.hourly_rate))
                }
              }}
              required
              className="mt-2 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {creators.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name || c.username || c.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Venue Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g., The Tabernacle"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              className="mt-2 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Full Street Address
            </label>
            <div className="relative mt-2">
              <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                required
                placeholder="152 Luckie St NW, Atlanta, GA 30303"
                value={eventAddress}
                onChange={(e) => setEventAddress(e.target.value)}
                className="w-full rounded-xl border border-neutral-800 bg-black py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Venue Latitude (Geofence)
              </label>
              <input
                type="text"
                placeholder="33.7586"
                value={venueLat}
                onChange={(e) => setVenueLat(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Venue Longitude (Geofence)
              </label>
              <input
                type="text"
                placeholder="-84.3913"
                value={venueLng}
                onChange={(e) => setVenueLng(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Appearance Date & Time
              </label>
              <div className="relative mt-2">
                <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full rounded-xl border border-neutral-800 bg-black py-2 pl-9 pr-3 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Rate (USD)
              </label>
              <div className="relative mt-2">
                <DollarSign className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
                <input
                  type="number"
                  min="50"
                  step="1"
                  required
                  value={creatorPayout}
                  onChange={(e) => setCreatorPayout(e.target.value)}
                  className="w-full rounded-xl border border-neutral-800 bg-black py-2 pl-8 pr-3 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-neutral-800 bg-black p-4 text-xs">
            <div className="flex justify-between text-neutral-400">
              <span>Talent Escrow Payout</span>
              <span className="font-mono text-white">${payoutNum.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-neutral-400">
              <span>Platform & Verification Fee (15%)</span>
              <span className="font-mono text-white">${platformFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-800 pt-2 text-sm font-bold text-emerald-400">
              <span>Total Escrow Deposit</span>
              <span className="font-mono">${totalDue.toFixed(2)}</span>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-900 bg-rose-950/50 p-3 text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !creatorId}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Preparing Stripe Escrow...</span>
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                <span>Fund Escrow & Lock Booking (${totalDue.toFixed(2)})</span>
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  )
}

export default function CreateBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
          Loading Booking Form...
        </div>
      }
    >
      <CreateBookingForm />
    </Suspense>
  )
}