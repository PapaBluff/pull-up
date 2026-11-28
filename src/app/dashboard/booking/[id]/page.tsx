'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import BookingReviewCard from '@/components/BookingReviewCard'

type BookingRecord = {
  id: string
  buyer_id: string
  creator_id: string
  mode: 'now' | 'schedule'
  scheduled_date: string | null
  scheduled_time: string | null
  hours: number
  location: string
  notes: string | null
  hourly_rate_cents: number
  total_amount_cents: number
  status: 'pending_payment' | 'paid_escrow' | 'accepted' | 'completed' | 'cancelled'
  payout_status?: string | null
  created_at: string
}

type ParticipantProfile = {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
}

const STATUS_BADGES: Record<BookingRecord['status'], string> = {
  pending_payment: 'bg-amber-950 border-amber-800 text-amber-300',
  paid_escrow: 'bg-emerald-950 border-emerald-800 text-emerald-300',
  accepted: 'bg-sky-950 border-sky-800 text-sky-300',
  completed: 'bg-neutral-800 border-neutral-700 text-white',
  cancelled: 'bg-red-950 border-red-800 text-red-300',
}

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const bookingId = params?.id || ''

  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [booking, setBooking] = useState<BookingRecord | null>(null)
  const [buyerProfile, setBuyerProfile] = useState<ParticipantProfile | null>(null)
  const [creatorProfile, setCreatorProfile] = useState<ParticipantProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  const loadBooking = useCallback(async () => {
    if (!bookingId) return
    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    setCurrentUserId(user.id)

    const { data: bookingRow, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .maybeSingle()

    if (error || !bookingRow) {
      setErrorMsg('Booking not found or you do not have access to view it.')
      setLoading(false)
      return
    }

    setBooking(bookingRow as BookingRecord)

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url')
      .in('id', [bookingRow.buyer_id, bookingRow.creator_id])

    if (profiles) {
      setBuyerProfile(profiles.find((p) => p.id === bookingRow.buyer_id) || null)
      setCreatorProfile(profiles.find((p) => p.id === bookingRow.creator_id) || null)
    }

    setLoading(false)
  }, [bookingId, router])

  useEffect(() => {
    loadBooking()
  }, [loadBooking])

  async function handleStatusChange(nextStatus: BookingRecord['status']) {
    if (!booking) return
    setUpdatingStatus(true)
    setErrorMsg(null)
    setStatusNotice(null)

    if (nextStatus === 'completed') {
      try {
        const res = await fetch('/api/bookings/release-escrow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId: booking.id }),
        })
        const data = await res.json()

        if (!res.ok) {
          setErrorMsg(data.error || 'Could not complete booking and release payout.')
          setUpdatingStatus(false)
          return
        }

        setBooking((prev) =>
          prev
            ? {
                ...prev,
                status: 'completed',
                payout_status: data.payoutReleased ? 'released' : 'pending_connect',
              }
            : null
        )
        if (data.message) setStatusNotice(data.message)
      } catch {
        setErrorMsg('Network error while releasing escrow payout.')
      } finally {
        setUpdatingStatus(false)
      }
      return
    }

    const supabase = createClient()
    const { error } = await supabase
      .from('bookings')
      .update({ status: nextStatus })
      .eq('id', booking.id)

    if (error) {
      setErrorMsg(error.message)
    } else {
      setBooking((prev) => (prev ? { ...prev, status: nextStatus } : null))
    }

    setUpdatingStatus(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
        LOADING BOOKING...
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-6 text-center space-y-4">
        <p className="text-sm text-neutral-300">{errorMsg || 'Booking unavailable.'}</p>
        <Link
          href="/dashboard"
          className="rounded-xl bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-black"
        >
          BACK TO BOOKINGS
        </Link>
      </div>
    )
  }

  const isCreator = currentUserId === booking.creator_id
  const isBuyer = currentUserId === booking.buyer_id
  const totalDollars = (booking.total_amount_cents / 100).toFixed(2)
  const rateDollars = (booking.hourly_rate_cents / 100).toFixed(2)
  const creatorName =
    creatorProfile?.full_name || creatorProfile?.username || 'Talent'
  const buyerName = buyerProfile?.full_name || buyerProfile?.username || 'Booker'

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center">
      <header className="w-full max-w-2xl px-6 py-6 flex items-center justify-between">
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          PULL UP
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-xs font-semibold tracking-wider uppercase text-neutral-400 hover:text-white transition"
          >
            ALL BOOKINGS
          </Link>
          <Link
            href="/dashboard/profile"
            className="text-xs font-semibold tracking-wider uppercase text-neutral-400 hover:text-white transition"
          >
            EDIT PROFILE
          </Link>
        </div>
      </header>

      <main className="w-full max-w-xl px-6 pb-20 space-y-6">
        <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase text-neutral-500">
                BOOKING #{booking.id.slice(0, 8)}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight mt-1">
                {creatorName}
              </h1>
              <p className="text-xs text-neutral-400 mt-0.5">
                Booked by {buyerName}
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                STATUS_BADGES[booking.status]
              }`}
            >
              {booking.status.replace('_', ' ')}
            </span>
          </div>

          <hr className="border-neutral-800" />

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                DISPATCH MODE
              </div>
              <div className="font-semibold text-white mt-1 uppercase">
                {booking.mode === 'now'
                  ? 'NOW (IMMEDIATE)'
                  : `SCHEDULED · ${booking.scheduled_date || ''} ${booking.scheduled_time || ''}`}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                DURATION & RATE
              </div>
              <div className="font-semibold text-white mt-1">
                {booking.hours} hr{booking.hours > 1 ? 's' : ''} @ ${rateDollars}/hr
              </div>
            </div>

            <div className="col-span-2">
              <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                LOCATION
              </div>
              <div className="font-semibold text-white mt-1">{booking.location}</div>
            </div>

            {booking.notes && (
              <div className="col-span-2">
                <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                  NOTES
                </div>
                <div className="text-neutral-300 mt-1">{booking.notes}</div>
              </div>
            )}
          </div>

          <hr className="border-neutral-800" />

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              TOTAL AMOUNT
            </span>
            <span className="text-2xl font-extrabold text-white">${totalDollars}</span>
          </div>

          {statusNotice && (
            <p className="rounded-xl border border-emerald-800 bg-emerald-950/60 px-3.5 py-2.5 text-xs text-emerald-300">
              {statusNotice}
            </p>
          )}

          {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}

          {/* Action Controls */}
          <div className="pt-2 flex flex-wrap gap-3">
            {isCreator &&
              (booking.status === 'paid_escrow' || booking.status === 'pending_payment') && (
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange('accepted')}
                  className="flex-1 rounded-xl bg-white py-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-neutral-200 disabled:opacity-50 transition"
                >
                  ACCEPT APPEARANCE
                </button>
              )}

            {(isCreator || isBuyer) &&
              (booking.status === 'accepted' || booking.status === 'paid_escrow') && (
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange('completed')}
                  className="flex-1 rounded-xl bg-emerald-400 py-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-emerald-300 disabled:opacity-50 transition"
                >
                  {updatingStatus ? 'RELEASING ESCROW...' : 'MARK COMPLETED'}
                </button>
              )}

            {(isCreator || isBuyer) &&
              booking.status !== 'completed' &&
              booking.status !== 'cancelled' && (
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusChange('cancelled')}
                  className="rounded-xl border border-neutral-800 px-4 py-3 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:border-red-500 hover:text-red-400 disabled:opacity-50 transition"
                >
                  CANCEL
                </button>
              )}
          </div>
        </div>

        {/* Post-Interaction Review Card */}
        {booking.status === 'completed' && currentUserId && (isBuyer || isCreator) && (
          <BookingReviewCard
            bookingId={booking.id}
            reviewerId={currentUserId}
            revieweeId={isBuyer ? booking.creator_id : booking.buyer_id}
            revieweeName={isBuyer ? creatorName : buyerName}
          />
        )}

        {creatorProfile?.username && (
          <div className="text-center">
            <Link
              href={`/u/${creatorProfile.username}`}
              className="text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition"
            >
              ← BACK TO @{creatorProfile.username}
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}