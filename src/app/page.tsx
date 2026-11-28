'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface TalentCardProfile {
  id: string
  username: string | null
  full_name: string | null
  city: string | null
  category: string | null
  bio: string | null
  hourly_rate: number | null
  avatar_url: string | null
}

const CATEGORIES = [
  {
    id: 'creators',
    title: 'CREATORS',
    subtitle: 'People',
    queryCategory: 'creators',
  },
  {
    id: 'help',
    title: 'HELP',
    subtitle: 'Services',
    queryCategory: 'home-help',
  },
  {
    id: 'experiences',
    title: 'EXPERIENCES',
    subtitle: 'Hangouts',
    queryCategory: 'experiences',
  },
  {
    id: 'entertainment',
    title: 'ENTERTAINMENT',
    subtitle: 'DJs / Hosts',
    queryCategory: 'social',
  },
]

export default function HomePage() {
  const router = useRouter()
  const supabase = createClient()

  const [whatQuery, setWhatQuery] = useState('')
  const [whereQuery, setWhereQuery] = useState('Atlanta, GA')
  const [whenDate, setWhenDate] = useState('')
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [nearbyPeople, setNearbyPeople] = useState<TalentCardProfile[]>([])
  const [loadingPeople, setLoadingPeople] = useState(true)

  useEffect(() => {
    async function loadHomeData() {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()

      if (currentUser) {
        setUser({ id: currentUser.id, email: currentUser.email })
      }

      let query = supabase
        .from('profiles')
        .select('id, username, full_name, city, category, bio, hourly_rate, avatar_url')
        .gt('hourly_rate', 0)
        .limit(4)

      if (currentUser?.id) {
        query = query.neq('id', currentUser.id)
      }

      const { data } = await query
      if (data && data.length > 0) {
        setNearbyPeople(data as TalentCardProfile[])
      }
      setLoadingPeople(false)
    }

    loadHomeData()
  }, [supabase])

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (whatQuery.trim()) params.set('q', whatQuery.trim())
    if (whereQuery.trim()) params.set('where', whereQuery.trim())
    if (whenDate) {
      params.set('when', 'schedule')
      params.set('date', whenDate)
    } else {
      params.set('when', 'now')
    }
    router.push(`/search?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-neutral-900">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
          <Link href="/" className="text-xl font-black tracking-tight">
            PULL UP
          </Link>

          <nav className="flex items-center gap-6 text-xs font-semibold tracking-wider uppercase">
            <Link href="/search" className="text-neutral-300 hover:text-white transition">
              Explore
            </Link>
            <Link href="/profile" className="text-neutral-300 hover:text-white transition">
              Become Available
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-white px-4 py-2 text-black font-bold hover:bg-neutral-200 transition"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-neutral-300 hover:text-white transition">
                  Log In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-white px-4 py-2 text-black font-bold hover:bg-neutral-200 transition"
                >
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero + Search Card */}
        <section className="max-w-4xl mx-auto px-6 pt-16 pb-16 border-b border-neutral-900">
          <div className="text-center space-y-3 mb-10">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight uppercase leading-tight">
              Find the Right Person.
              <br />
              Make Something Happen.
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="rounded-3xl border border-neutral-800 bg-neutral-950 p-6 sm:p-8 space-y-5"
          >
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                Who or what are you looking for?
              </label>
              <input
                type="text"
                value={whatQuery}
                onChange={(e) => setWhatQuery(e.target.value)}
                placeholder="Photographer, chef, DJ, creator, someone to hang out..."
                className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                  Where?
                </label>
                <input
                  type="text"
                  value={whereQuery}
                  onChange={(e) => setWhereQuery(e.target.value)}
                  placeholder="Atlanta, GA"
                  className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                  When?
                </label>
                <input
                  type="date"
                  value={whenDate}
                  onChange={(e) => setWhenDate(e.target.value)}
                  className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3.5 text-sm text-white focus:border-white focus:outline-none transition"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                type="submit"
                className="w-full sm:w-auto min-w-[220px] rounded-xl bg-white px-8 py-4 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
              >
                FIND PEOPLE
              </button>
            </div>
          </form>
        </section>

        {/* What Do You Need? */}
        <section className="max-w-6xl mx-auto px-6 py-14 border-b border-neutral-900">
          <h2 className="text-center text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400 mb-8">
            WHAT DO YOU NEED?
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/search?category=${cat.queryCategory}`}
                className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 flex flex-col justify-between gap-4 hover:border-neutral-600 transition"
              >
                <span className="text-sm font-black uppercase tracking-wider text-white">
                  {cat.title}
                </span>
                <span className="text-xs font-semibold text-neutral-400">
                  {cat.subtitle}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* People Near You */}
        <section className="max-w-6xl mx-auto px-6 py-14 border-b border-neutral-900">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400">
              PEOPLE NEAR YOU
            </h2>
            <Link
              href="/search"
              className="text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition"
            >
              See All →
            </Link>
          </div>

          {loadingPeople ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-72 rounded-2xl border border-neutral-900 bg-neutral-950 animate-pulse"
                />
              ))}
            </div>
          ) : nearbyPeople.length === 0 ? (
            <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-white">No available profiles listed yet</p>
              <p className="text-xs text-neutral-400">
                Set an hourly rate on your profile to appear on the board.
              </p>
              <Link
                href="/profile"
                className="inline-block rounded-xl bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
              >
                Set Your Rate
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {nearbyPeople.map((person) => {
                const name = person.full_name || person.username || 'PULL UP Talent'
                const initial = name.charAt(0).toUpperCase()
                const profileHref = person.username
                  ? `/u/${person.username}`
                  : `/dashboard/book?creatorId=${person.id}`

                return (
                  <div
                    key={person.id}
                    className="rounded-2xl border border-neutral-800 bg-neutral-950 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt={name}
                          className="h-44 w-full object-cover border-b border-neutral-900"
                        />
                      ) : (
                        <div className="h-44 w-full bg-neutral-900 border-b border-neutral-800 flex items-center justify-center text-3xl font-black text-neutral-500">
                          {initial}
                        </div>
                      )}

                      <div className="p-5 space-y-1.5">
                        <h3 className="text-base font-bold text-white truncate">{name}</h3>
                        <p className="text-xs font-medium text-neutral-300 capitalize">
                          {person.category || 'Creator'}
                        </p>
                        <p className="text-xs text-neutral-400 truncate">
                          {person.city || 'Atlanta'}
                        </p>
                        <p className="pt-2 text-sm font-extrabold text-white">
                          ${person.hourly_rate ?? 0}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5">
                      <Link
                        href={profileHref}
                        className="block w-full rounded-xl border border-neutral-700 bg-black py-2.5 text-center text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-black transition"
                      >
                        View Profile
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Make Yourself Available CTA */}
        <section className="max-w-4xl mx-auto px-6 py-16 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
            Make Yourself Available
          </h2>
          <p className="text-sm text-neutral-300 max-w-md mx-auto leading-relaxed">
            Got a skill, talent, or time to offer?
            <br />
            Create a profile. Set your price. Get booked.
          </p>
          <div className="pt-2">
            <Link
              href="/profile"
              className="inline-block rounded-xl bg-white px-8 py-4 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
            >
              JOIN PULL UP
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}