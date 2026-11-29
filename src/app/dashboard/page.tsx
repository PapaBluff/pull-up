'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface UserProfile {
  id: string
  full_name: string | null
  username: string | null
  bio: string | null
  city: string | null
  category: string | null
  phone_number: string | null
  hourly_rate: number | null
  avatar_url: string | null
  stripe_account_id: string | null
  role: string | null
}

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
  const [profile, setProfile] = useState<UserProfile | null>(null)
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
          supabase
            .from('profiles')
            .select(
              'id, full_name, username, bio, city, category, phone_number, hourly_rate, avatar_url, stripe_account_id, role'
            )
            .eq('id', user.id)
            .maybeSingle(),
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

      if (profileData) setProfile(profileData as UserProfile)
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
  const hourlyRate = Number(profile?.hourly_rate ?? 0)
  const isAcceptingBookings = hourlyRate > 0

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        {/* Top Header */}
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
              Edit Profile & Rate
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
        ) : !userId ? (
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
            {/* Left Column: Comprehensive Profile Overview */}
            <aside className="lg:col-span-4 space-y-6">
              <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={displayName}
                        className="h-14 w-14 rounded-2xl object-cover border border-neutral-800 shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-xl font-black text-white shrink-0">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-lg font-extrabold text-white truncate">
                        {displayName}
                      </h2>
                      <p className="text-xs text-neutral-400 truncate">
                        {cleanHandle ? `@${cleanHandle}` : 'No @handle set yet'}
                      </p>
                      {userEmail && (
                        <p className="text-xs text-neutral-500 truncate mt-0.5">
                          {userEmail}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-sm text-neutral-300 leading-relaxed">
                  {profile?.bio ||
                    'Add a bio, city, and hourly rate so hosts and talent know what you pull up for.'}
                </p>

                <dl className="grid grid-cols-2 gap-3 border-t border-neutral-900 pt-4 text-xs">
                  <div>
                    <dt className="font-bold uppercase tracking-wider text-neutral-500">
                      City
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {profile?.city || 'Not set'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-wider text-neutral-500">
                      Category
                    </dt>
                    <dd className="mt-1 font-semibold capitalize text-white">
                      {profile?.category?.replace('-', ' ') || 'Not set'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-wider text-neutral-500">
                      Phone
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {profile?.phone_number || 'Not set'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold uppercase tracking-wider text-neutral-500">
                      Hourly Rate
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {isAcceptingBookings ? `$${hourlyRate}/hr` : 'Not listed ($0)'}
                    </dd>
                  </div>
                </dl>

                <div className="border-t border-neutral-900 pt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-neutral-500">
                      Booking Status
                    </span>
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        isAcceptingBookings ? 'text-emerald-400' : 'text-neutral-400'
                      }`}
                    >
                      {isAcceptingBookings ? 'Bookable' : 'Host / Unlisted'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-neutral-500">
                      Stripe Payouts
                    </span>
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        profile?.stripe_account_id ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {profile?.stripe_account_id ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 pt-1">
                  <Link
                    href="/dashboard/profile"
                    className="w-full rounded-xl bg-white px-4 py-3 text-center text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                  >
                    Update Profile & Rate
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
              </section>
            </aside>

            {/* Right Column: Bookings & Dispatch Alerts */}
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