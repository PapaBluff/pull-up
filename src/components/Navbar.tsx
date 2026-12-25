'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

export default function Navbar() {
  const pathname = usePathname()
  const supabase = useMemo(() => createClient(), [])

  const [user, setUser] = useState<User | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)

  useEffect(() => {
    let active = true

    async function syncUserAndHandle(nextUser: User | null) {
      if (!active) return
      setUser(nextUser)

      if (!nextUser) {
        setUsername(null)
        setHasUnread(false)
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', nextUser.id)
        .maybeSingle()

      if (!active) return
      const clean = data?.username ? String(data.username).replace(/^@/, '') : null
      setUsername(clean || nextUser.email?.split('@')[0] || 'member')

      // Check for recent messages on bookings the user is part of
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .neq('sender_id', nextUser.id)

      if (active) {
        setHasUnread((count ?? 0) > 0)
      }
    }

    supabase.auth.getUser().then(({ data }) => {
      syncUserAndHandle(data.user ?? null)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncUserAndHandle(session?.user ?? null)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase])

  async function handleLogout() {
    setSigningOut(true)
    await supabase.auth.signOut()
    setUser(null)
    setUsername(null)
    setHasUnread(false)
    setSigningOut(false)
    window.location.href = '/'
  }

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-800 bg-black/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-7">
          <a
            href="/"
            className="text-lg font-black tracking-tight text-white shrink-0"
          >
            PULL UP
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-300"
          >
            <Link
              href="/search"
              className={`hover:text-white transition ${
                pathname === '/search' ? 'text-white' : ''
              }`}
            >
              Explore
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setAboutOpen(true)}
              onMouseLeave={() => setAboutOpen(false)}
            >
              <button
                type="button"
                onClick={() => setAboutOpen((prev) => !prev)}
                className={`flex items-center gap-1 hover:text-white transition cursor-pointer ${
                  pathname?.startsWith('/about') ||
                  pathname?.startsWith('/advertise') ||
                  pathname?.startsWith('/safety')
                    ? 'text-white'
                    : ''
                }`}
              >
                About
                <span className="text-[10px]">▾</span>
              </button>

              {aboutOpen && (
                <div className="absolute left-0 top-full pt-2 w-44 z-50">
                  <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-xl">
                    <Link
                      href="/about"
                      onClick={() => setAboutOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-900 hover:text-white transition"
                    >
                      About
                    </Link>
                    <Link
                      href="/advertise"
                      onClick={() => setAboutOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-900 hover:text-white transition"
                    >
                      Advertise
                    </Link>
                    <Link
                      href="/safety"
                      onClick={() => setAboutOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-900 hover:text-white transition"
                    >
                      Safety
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-4 text-sm font-medium">
          {user ? (
            <>
              <Link
                href="/dashboard/messages"
                className="relative flex items-center gap-1.5 text-neutral-300 hover:text-white transition"
              >
                Messages
                {hasUnread && (
                  <span
                    aria-label="New messages"
                    className="h-2 w-2 rounded-full bg-emerald-400"
                  />
                )}
              </Link>
              <Link
                href="/dashboard"
                className="text-neutral-300 hover:text-white transition"
              >
                Dashboard
              </Link>
              <Link
                href="/dashboard/profile"
                className="text-neutral-300 hover:text-white transition"
              >
                {username ? `@${username}` : 'Profile'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="rounded-lg border border-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:border-neutral-600 hover:text-white transition disabled:opacity-50 cursor-pointer"
              >
                {signingOut ? 'Signing Out...' : 'Log Out'}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-neutral-300 hover:text-white transition"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-black hover:bg-neutral-200 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
