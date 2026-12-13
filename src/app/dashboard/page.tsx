'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface FullUserProfile {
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
  is_available?: boolean | null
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
  const [profile, setProfile] = useState<FullUserProfile | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [loading, setLoading] = useState(true)

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [city, setCity] = useState('')
  const [category, setCategory] = useState('creators')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [hourlyRate, setHourlyRate] = useState('0')
  const [isAvailable, setIsAvailable] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [connectingStripe, setConnectingStripe] = useState(false)
  const [profileNotice, setProfileNotice] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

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

      const loaded: FullUserProfile = profileData
        ? (profileData as FullUserProfile)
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

      setProfile(loaded)
      setFullName(loaded.full_name || '')
      setUsername(loaded.username || '')
      setBio(loaded.bio || '')
      setCity(loaded.city || '')
      setCategory(loaded.category || 'creators')
      setPhoneNumber(loaded.phone_number || '')
      setHourlyRate(loaded.hourly_rate != null ? String(loaded.hourly_rate) : '0')
      setIsAvailable(loaded.is_available ?? Number(loaded.hourly_rate ?? 0) > 0)

      if (bookingData) setBookings(bookingData as BookingRow[])
      if (notifData) setNotifications(notifData as NotificationRow[])
      setLoading(false)
    }

    loadHub()

    return () => {
      active = false
    }
  }, [supabase])

  async function handleSaveFullProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return

    setSavingProfile(true)
    setProfileNotice(null)
    setProfileError(null)

    const cleanHandle = username.trim().replace(/^@/, '').toLowerCase()
    const cleanRate = Math.max(0, Number(hourlyRate) || 0)

    const payload = {
      id: userId,
      full_name: fullName.trim() || null,
      username: cleanHandle || null,
      bio: bio.trim() || null,
      city: city.trim() || null,
      category: category || null,
      phone_number: phoneNumber.trim() || null,
      hourly_rate: cleanRate,
      is_available: isAvailable,
    }

    const { error } = await supabase.from('profiles').upsert(payload)

    if (error) {
      setProfileError(error.message)
      setSavingProfile(false)
      return
    }

    setUsername(cleanHandle)
    setProfile((prev) => ({
      ...(prev ?? {
        id: userId,
        avatar_url: null,
        stripe_account_id: null,
      }),
      ...payload,
    }))
    setProfileNotice('Profile saved.')
    setSavingProfile(false)
  }

  async function handleStripeConnect() {
    setConnectingStripe(true)
    setProfileError(null)

    try {
      const res = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnPath: '/dashboard' }),
      })
      const data = await res.json()
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Could not start Stripe Connect onboarding.')
      }
      window.location.href = data.url
    } catch (err: any) {
      setProfileError(err.message)
      setConnectingStripe(false)
    }
  }

  const displayName =
    profile?.full_name || profile?.username || userEmail?.split('@')[0] || 'PULL UP Member'
  const cleanHandle = profile?.username ? profile.username.replace(/^@/, '') : null

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-5xl px-6 pt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link href="/" className="text-xs font-semibold text-neutral-400 hover:text-white transition">
            ← Explore
          </Link>
          <Link href="/dashboard/messages" className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition">
            <span>Messages</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black leading-none text-black">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
        <Link href={profile?.username ? `/u/${profile.username}` : "/dashboard/profile"} className="rounded-lg border border-neutral-800 px-3.5 py-2 text-xs font-semibold text-white hover:border-white transition">
          ← Back to storefront
        </Link>
      </div>
      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
            Operations Board & Profile
          </p>
          <h1 className="mt-1 text-3xl font-black uppercase tracking-tight">
            {loading ? 'Loading Hub...' : displayName}
          </h1>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-sm text-neutral-400">
            Loading your profile and dispatch activity...
          </div>
        ) : !userId ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 space-y-4">
            <h2 className="text-lg font-bold">Sign in to view your profile & dispatch hub</h2>
            <p className="text-sm text-neutral-400">
              Log in to manage your full profile, hourly rate, Stripe payouts, and bookings.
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
            {/* Full Profile Form & Status */}
            <aside className="lg:col-span-5 space-y-6">
              <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-neutral-900 pb-4">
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
                        <p className="text-xs text-neutral-500 truncate mt-0.5">{userEmail}</p>
                      )}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSaveFullProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Username
                      </label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="handle"
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Atlanta, GA"
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      >
                        <option value="creators">Creators & Photography</option>
                        <option value="home-help">Home Help</option>
                        <option value="social">Social</option>
                        <option value="learning">Learning</option>
                        <option value="experiences">Experiences</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                      Bio
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="What you do, gear/skills, or what events you pull up to..."
                      className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Hourly Rate (USD)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-3.5 py-3 text-xs">
                    <span className="font-bold uppercase tracking-wider text-neutral-200">
                      Available for Dispatch
                    </span>
                    <input
                      type="checkbox"
                      checked={isAvailable}
                      onChange={(e) => setIsAvailable(e.target.checked)}
                      className="h-4 w-4 accent-white"
                    />
                  </label>

                  <div className="rounded-xl border border-neutral-800 bg-black px-3.5 py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                        Stripe Payouts
                      </div>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {profile?.stripe_account_id
                          ? `Connected (${profile.stripe_account_id.slice(0, 10)}...)`
                          : 'Not connected'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStripeConnect}
                      disabled={connectingStripe}
                      className="shrink-0 rounded-lg border border-neutral-700 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:border-white transition disabled:opacity-50 cursor-pointer"
                    >
                      {connectingStripe
                        ? 'Opening...'
                        : profile?.stripe_account_id
                        ? 'Manage'
                        : 'Connect'}
                    </button>
                  </div>

                  {profileError && (
                    <p className="rounded-xl border border-rose-900 bg-rose-950/50 px-3 py-2 text-xs text-rose-400">
                      {profileError}
                    </p>
                  )}

                  {profileNotice && (
                    <p className="rounded-xl border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-xs text-emerald-300">
                      {profileNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full rounded-xl bg-white px-4 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingProfile ? 'Saving Profile...' : 'Save Profile'}
                  </button>
                </form>
              </section>
            </aside>

            {/* Bookings & Dispatch Alerts */}
            <div className="lg:col-span-7 space-y-8">
              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Dispatch Bookings ({bookings.length})
                </h2>

                {bookings.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
                    <p className="text-sm font-bold text-white">No dispatch bookings yet</p>
                    <p className="mt-1 text-xs text-neutral-400">
                      Bookings you host or accept will appear here.
                    </p>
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
