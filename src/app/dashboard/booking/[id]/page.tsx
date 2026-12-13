'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MapPin, ShieldCheck, Clock, KeyRound, DollarSign } from 'lucide-react'
import PullUpChatThread from '@/components/PullUpChatThread'

interface BookingDetail {
  id: string
  buyer_id: string | null
  creator_id: string | null
  status: string | null
  amount: number | string | null
  platform_fee: number | string | null
  creator_payout: number | string | null
  total_amount: number | string | null
  event_address: string | null
  venue_name: string | null
  scheduled_at: string | null
  pin_code: string | null
  check_in_otp: string | null
  arrival_status: string | null
  host_confirmed: boolean | null
  payout_status: string | null
}

interface ProfileSummary {
  id: string
  username: string | null
  full_name: string | null
  hourly_rate: number | string | null
}

export default function BookingControlPanelPage() {
  const params = useParams<{ id: string }>()
  const bookingId = params?.id
  const supabase = useMemo(() => createClient(), [])

  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [creator, setCreator] = useState<ProfileSummary | null>(null)
  const [buyer, setBuyer] = useState<ProfileSummary | null>(null)
  const [pinInput, setPinInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    if (!bookingId) return
    let active = true

    async function loadBooking() {
      const { data: authData } = await supabase.auth.getUser()
      if (active) setCurrentUserId(authData.user?.id ?? null)

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single()

      if (!active) return

      if (error || !data) {
        setFeedback({ type: 'err', text: error?.message || 'Booking not found.' })
        setLoading(false)
        return
      }

      setBooking(data)

      const profileIds = [data.creator_id, data.buyer_id].filter(Boolean) as string[]
      if (profileIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, username, full_name, hourly_rate')
          .in('id', profileIds)

        if (active && profiles) {
          setCreator(profiles.find((p) => p.id === data.creator_id) || null)
          setBuyer(profiles.find((p) => p.id === data.buyer_id) || null)
        }
      }

      setLoading(false)
    }

    loadBooking()
    return () => {
      active = false
    }
  }, [bookingId, supabase])

  async function handleVerifyArrival(e: React.FormEvent) {
    e.preventDefault()
    if (!booking) return
    setFeedback(null)

    const expectedPin = (booking.pin_code || booking.check_in_otp || '').trim()
    if (expectedPin && pinInput.trim() !== expectedPin) {
      setFeedback({ type: 'err', text: 'Invalid check-in PIN. Check the 4-digit booking code.' })
      return
    }

    setSaving(true)
    const { data, error } = await supabase
      .from('bookings')
      .update({
        arrival_status: 'verified',
        host_confirmed: true,
      })
      .eq('id', booking.id)
      .select('*')
      .single()

    setSaving(false)

    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }

    if (data) setBooking(data)
    setPinInput('')
    setFeedback({ type: 'ok', text: 'Arrival verified on-site.' })
  }

  async function handleReleaseEscrow() {
    if (!booking) return
    setFeedback(null)
    setSaving(true)

    const { data, error } = await supabase
      .from('bookings')
      .update({
        status: 'completed',
        payout_status: 'released',
        released_at: new Date().toISOString(),
      })
      .eq('id', booking.id)
      .select('*')
      .single()

    setSaving(false)

    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }

    if (data) setBooking(data)
    setFeedback({ type: 'ok', text: 'Escrow marked released and booking completed.' })
  }

  async function handleCancelBooking() {
    if (!booking) return
    setFeedback(null)
    setSaving(true)

    const { data, error } = await supabase
      .from('bookings')
      .update({
        status: 'cancelled',
      })
      .eq('id', booking.id)
      .select('*')
      .single()

    setSaving(false)

    if (error) {
      setFeedback({ type: 'err', text: error.message })
      return
    }

    if (data) setBooking(data)
    setFeedback({ type: 'ok', text: 'Booking cancelled.' })
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-black px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-neutral-800 bg-neutral-950 p-8 text-sm text-neutral-400">
          Loading booking control panel...
        </div>
      </main>
    )
  }

  if (!booking) {
    return (
      <main className="min-h-screen bg-black px-6 py-12 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
          <p className="text-base font-bold text-white">Booking not found</p>
          {feedback && <p className="text-xs text-red-400">{feedback.text}</p>}
          <Link
            href="/dashboard"
            className="inline-block rounded-xl border border-neutral-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
          >
            ← Back to Dispatch
          </Link>
        </div>
      </main>
    )
  }

  const totalAmount = Number(booking.total_amount ?? booking.amount ?? 0)
  const creatorPayout = Number(booking.creator_payout ?? totalAmount)
  const platformFee = Number(booking.platform_fee ?? 0)
  const isVerified = booking.arrival_status === 'verified'
  const isReleased = booking.payout_status === 'released'
  const isCancelled = booking.status === 'cancelled'
  const creatorLabel = creator?.full_name || creator?.username || 'Creator'
  const buyerLabel = buyer?.full_name || buyer?.username || 'Host'

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400">
          <Link href="/dashboard" className="hover:text-white transition">
            ← All Bookings
          </Link>
          <Link href="/dashboard/telemetry" className="hover:text-white transition">
            Live Telemetry →
          </Link>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-800 bg-emerald-950/60 text-emerald-300'
                : 'border-red-800 bg-red-950/60 text-red-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="rounded-3xl border border-neutral-800 bg-neutral-950 p-7 space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-800 pb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-neutral-400">
                BOOKING #{booking.id.slice(0, 8).toUpperCase()}
              </p>
              <h1 className="mt-1 text-3xl font-black tracking-tight text-white">
                {creatorLabel}
              </h1>
              <p className="mt-1 text-sm text-neutral-400">Booked by {buyerLabel}</p>
            </div>

            <div className="flex flex-col items-end gap-2">
              <span className="rounded-full border border-neutral-600 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                {(booking.status || 'pending').replace('_', ' ')}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase ${
                  isVerified
                    ? 'border border-emerald-800 bg-emerald-950 text-emerald-400'
                    : 'border border-amber-800 bg-amber-950 text-amber-400'
                }`}
              >
                {isVerified ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" /> Arrival Verified
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" /> Arrival Pending
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Schedule & Payout Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Scheduled Time
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {booking.scheduled_at
                  ? new Date(booking.scheduled_at).toLocaleString()
                  : 'Immediate / Unscheduled'}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Creator Payout & Fee
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                ${creatorPayout.toFixed(2)} payout
                {platformFee > 0 ? ` · $${platformFee.toFixed(2)} fee` : ''}
              </p>
            </div>
          </div>

          {/* Location & PIN */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 border-b border-neutral-800 pb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Location
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {booking.venue_name || 'Private Venue'}
              </p>
              {booking.event_address && (
                <p className="mt-0.5 flex items-start gap-1.5 text-xs text-neutral-400">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
                  {booking.event_address}
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Check-In PIN
              </p>
              <p className="mt-1 flex items-center gap-2 font-mono text-lg font-black tracking-widest text-white">
                <KeyRound className="h-4 w-4 text-neutral-400" />
                {booking.pin_code || booking.check_in_otp || 'N/A'}
              </p>
            </div>
          </div>

          {/* Total Amount */}
          <div className="flex items-center justify-between border-b border-neutral-800 pb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              Total Amount
            </span>
            <span className="text-3xl font-black text-white">
              ${totalAmount.toFixed(2)}
            </span>
          </div>

          {/* Dispatch Controls */}
          {!isCancelled && (
            <div className="space-y-4">
              {!isVerified && (
                <form
                  onSubmit={handleVerifyArrival}
                  className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-neutral-800 bg-black p-4"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder={`Enter PIN (${booking.pin_code || '4829'})`}
                    className="flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 disabled:opacity-50 transition"
                  >
                    Verify Arrival
                  </button>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCancelBooking}
                  disabled={saving || isReleased}
                  className="rounded-xl border border-neutral-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-red-500 hover:text-red-400 disabled:opacity-40 transition"
                >
                  Cancel
                </button>

                {!isReleased && (
                  <button
                    type="button"
                    onClick={handleReleaseEscrow}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-emerald-300 disabled:opacity-50 transition"
                  >
                    <DollarSign className="h-4 w-4" />
                    Release Escrow (${creatorPayout.toFixed(2)})
                  </button>
                )}
              </div>
            </div>
          )}

          {creator?.username && (
            <div className="pt-2 text-center">
              <Link
                href={`/u/${creator.username}`}
                className="text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition"
              >
                ← Back to @{creator.username}
              </Link>
            </div>
          )}
        </div>

        {/* Context-Anchored Live Coordination Chat */}
        {currentUserId &&
          booking.buyer_id &&
          booking.creator_id &&
          (currentUserId === booking.buyer_id || currentUserId === booking.creator_id) &&
          booking.buyer_id !== booking.creator_id && (
            <PullUpChatThread
              currentUserId={currentUserId}
              otherUserId={
                currentUserId === booking.buyer_id ? booking.creator_id : booking.buyer_id
              }
              otherUserName={
                currentUserId === booking.buyer_id ? creatorLabel : buyerLabel
              }
              bookingId={booking.id}
              contextLabel={
                booking.venue_name ||
                booking.event_address ||
                `Booking #${booking.id.slice(0, 8).toUpperCase()}`
              }
            />
          )}
      </div>
    </main>
  )
}