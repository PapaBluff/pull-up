'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface CreatorProfile {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  role: string | null
  hourly_rate: number | string | null
  bio: string | null
}

const CATEGORIES = [
  { title: 'CREATORS', subtitle: 'People & talent', query: 'Creator' },
  { title: 'HELP', subtitle: 'Services & tasks', query: 'Help' },
  { title: 'EXPERIENCES', subtitle: 'Hangouts & events', query: 'Experiences' },
  { title: 'ENTERTAINMENT', subtitle: 'DJs, hosts & more', query: 'Entertainment' },
]

export default function HomePage() {
  const router = useRouter()
  const queryInputRef = useRef<HTMLInputElement | null>(null)

  const [queryOpen, setQueryOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('Atlanta, GA')
  const [date, setDate] = useState('')
  const [creators, setCreators] = useState<CreatorProfile[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, role, hourly_rate, bio')
      .order('created_at', { ascending: false })
      .limit(4)
      .then(({ data }) => {
        if (data) setCreators(data)
      })
  }, [])

  function handleFindPeopleClick() {
    if (!queryOpen) {
      setQueryOpen(true)
      setTimeout(() => queryInputRef.current?.focus(), 0)
      return
    }

    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (location.trim()) params.set('location', location.trim())
    if (date) params.set('date', date)
    router.push(`/search?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-6xl px-6 py-10 space-y-12">
        {/* Top Hero: Search + Find People (with "Who or what are you looking for?" behind it) beside "Make Yourself Available" */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border border-neutral-800 bg-neutral-950 p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Atlanta & Beyond
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight uppercase">
                Find the right person. Make something happen.
              </h1>
              <p className="mt-2 text-sm text-neutral-400">
                Book real people and creators for in-person appearances right now or on schedule.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                    Where?
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Atlanta, GA"
                    className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                    When?
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleFindPeopleClick}
                  className="w-full rounded-xl bg-white px-5 py-3.5 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                >
                  {queryOpen ? 'Search People' : 'Find People'}
                </button>

                {queryOpen && (
                  <div className="rounded-xl border border-neutral-800 bg-black p-4">
                    <label
                      htmlFor="who-or-what"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5"
                    >
                      Who or what are you looking for?
                    </label>
                    <input
                      id="who-or-what"
                      ref={queryInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFindPeopleClick()
                      }}
                      placeholder="Photographer, chef, DJ, creator, someone to hang out..."
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Make Yourself Available */}
          <div className="lg:col-span-5 rounded-2xl border border-neutral-800 bg-neutral-950 p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Get Booked
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight uppercase">
                Make Yourself Available.
              </h2>
              <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
                Got a skill, talent, or time to offer? Create a profile, set your hourly rate, and accept bookings when you pull up.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/profile"
                className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
              >
                Set Your Rate
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-xl border border-neutral-700 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
              >
                Join PULL UP
              </Link>
            </div>
          </div>
        </section>

        {/* 2-Column Side-by-Side Section: Explore (Left) + Become a Member (Right) */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Explore Column */}
          <div className="lg:col-span-8 space-y-8">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Explore — What Do You Need?
                </h2>
                <Link
                  href="/search"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition"
                >
                  Explore All →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.title}
                    href={`/search?q=${encodeURIComponent(cat.query)}`}
                    className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 hover:border-neutral-600 transition"
                  >
                    <p className="text-sm font-black uppercase tracking-wide text-white">
                      {cat.title}
                    </p>
                    <p className="mt-1 text-xs text-neutral-400">{cat.subtitle}</p>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  People Near You
                </h2>
                <Link
                  href="/search"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition"
                >
                  See All →
                </Link>
              </div>

              {creators.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
                  <p className="text-sm font-bold text-white">
                    No available profiles listed yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Set an hourly rate on your profile to appear on the board.
                  </p>
                  <Link
                    href="/dashboard/profile"
                    className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                  >
                    Set Your Rate
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {creators.map((person) => {
                    const rate = Number(person.hourly_rate ?? 0)
                    return (
                      <Link
                        key={person.id}
                        href={person.username ? `/u/${person.username}` : '/search'}
                        className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 hover:border-neutral-600 transition"
                      >
                        <div className="flex items-center gap-3">
                          {person.avatar_url && (
                            <img
                              src={person.avatar_url}
                              alt={person.full_name || person.username || 'Member'}
                              className="h-11 w-11 rounded-full object-cover border border-neutral-700 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-base font-bold text-white">
                                {person.full_name || person.username || 'Member'}
                              </p>
                              <span className="shrink-0 text-sm font-extrabold text-white">
                                {rate > 0 ? `$${rate}/hr` : 'Open Rate'}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-neutral-400">
                              {person.bio || person.role || 'Member'}
                            </p>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Become a Member Column */}
          <aside className="lg:col-span-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Membership
              </p>
              <h2 className="mt-2 text-2xl font-black uppercase tracking-tight">
                Become a Member
              </h2>
              <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
                Whether you are booking talent for a shoot, hosting an event, or pulling up in person, get direct dispatch access and booking protection.
              </p>
            </div>

            <ul className="space-y-2.5 text-xs text-neutral-300 border-t border-neutral-800 pt-4">
              <li>• Instant & scheduled in-person booking requests</li>
              <li>• Direct creator storefront & live availability toggle</li>
              <li>• Real-time dashboard alerts & check-in tracking</li>
            </ul>

            <div className="pt-2 flex flex-col gap-2.5">
              <Link
                href="/signup"
                className="w-full rounded-xl bg-white px-4 py-3 text-center text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition"
              >
                Become a Member
              </Link>
              <Link
                href="/search"
                className="w-full rounded-xl border border-neutral-700 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
              >
                Browse Explore
              </Link>
            </div>
          </aside>
        </section>
      </main>
    </div>
  )
}