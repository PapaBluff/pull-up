'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import ProfileCard, { SharedProfileData } from '@/components/ProfileCard'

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
  const supabase = useMemo(() => createClient(), [])

  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [profile, setProfile] = useState<SharedProfileData | null>(null)
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadHub() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        setLoading(false)
        return
      }

      setUserId(user.id)
      setUserEmail(user.email ?? null)

      const [{ data: profileData }, { data: bookingData }, { data: notifData }] =
        await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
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

      if (!active) return

      const baseProfile: SharedProfileData = profileData
        ? (profileData as SharedProfileData)
        : {
            id: user.id,
            full_name: null,
            username: null,
            bio: null,
            city: null,
            category: 'creators',
            phone_number: null,
            hourly_rate: 0,
            avatar_url: null,
            stripe_account_id: null,
            is_available: false,
          }

      setProfile(baseProfile)
      if (bookingData) setBookings(bookingData as BookingRow[])
      if (notifData) setNotifications(notifData as NotificationRow[])
      setLoading(false)
    }

    loadHub()

    return () => {
      active = false
    }
  }, [supabase])

  const displayName =
    profile?.full_name || profile?.username || userEmail?.split('@')[0] || 'PULL UP Member'
  const cleanHandle = profile?.username ? profile.username.replace(/^@/, '') : null

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              Operations Board & Profile
            </p>
            <h1 className="mt-1 text-3xl font-black uppercase tracking-tight">
              {loading ? 'Loading Hub...' : displayName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/profile"
              className="rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
            >
              Full Profile & Stripe
            </Link>
            <Link
              href="/dashboard/book"
              className="rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
            >
              New Booking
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
            Loading your profile and dispatch activity...
          </div>
        ) : !userId || !profile ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
            <h2 className="text-lg font-bold">Sign in to view your profile & dispatch hub</h2>
            <p className="text-sm text-neutral-400">
              Log in to manage your basic profile info, hourly rate, Stripe payouts, and active bookings.
            </p>
            <Link
              href="/login?next=%2Fdashboard"
              className="inline-block rounded-xl bg-white px-5 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
            >
              Log In
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-4 space-y-6">
              <ProfileCard
                profile={profile}
                email={userEmail}
                editable
                showPrivateDetails
                onProfileUpdated={(updated) => setProfile(updated)}
                footerActions={
                  <div className="flex flex-col gap-2.5">
                    <Link
                      href="/dashboard/profile"
                      className="w-full rounded-xl bg-white px-4 py-3 text-center text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                    >
                      Manage Rate & Stripe
                    </Link>
                    {cleanHandle && (
                      <Link
                        href={`/u/${cleanHandle}`}
                        className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-neutral-200 hover:border-neutral-600 transition"
                      >
                        View Public Storefront
                      </Link>
                    )}
                  </div>
                }
              />
            </aside>

            <div className="lg:col-span-8 space-y-8">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                    Dispatch Bookings ({bookings.length})
                  </h2>
                  <Link
                    href="/dashboard/book"
                    className="text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition"
                  >
                    + Book Talent
                  </Link>
                </div>

                {bookings.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center space-y-3">
                    <p className="text-sm font-bold text-white">No dispatch bookings yet</p>
                    <p className="text-xs text-neutral-400">
                      Book local talent or set your hourly rate to receive incoming requests.
                    </p>
                    <Link
                      href="/dashboard/book"
                      className="inline-block rounded-xl bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                    >
                      Create Booking
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bookings.map((b) => {
                      const displayAmount = Number(b.total_amount ?? b.amount ?? 0)
                      const roleLabel = b.creator_id === userId ? 'As Talent' : 'As Host'
                      return (
                        <Link
                          key={b.id}
                          href={`/dashboard/booking/${b.id}`}
                          className="block rounded-2xl border border-neutral-800 bg-neutral-950 p-5 hover:border-neutral-600 transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                              {b.status || 'pending'} · {roleLabel}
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
                            <p className="mt-0.5 text-xs text-neutral-400">
                              {b.event_address}
                            </p>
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

              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Dispatch Alerts ({notifications.length})
                </h2>

                {notifications.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 text-center">
                    <p className="text-sm font-bold text-white">No dispatch alerts yet</p>
                    <p className="mt-1 text-xs text-neutral-400">
                      Arrival check-ins, payment holds, and booking updates appear here.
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
          </div>
        )}
      </main>
    </div>
  )
}
