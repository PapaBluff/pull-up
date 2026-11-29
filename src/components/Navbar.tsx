'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

const LEFT_NAV_LINKS = [
  { href: '/search', label: 'Explore' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [user, setUser] = useState<User | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true

    async function syncUserAndHandle(nextUser: User | null) {
      if (!active) return
      setUser(nextUser)

      if (!nextUser) {
        setUsername(null)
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

  const becomeAvailableHref = user
    ? '/dashboard/profile'
    : `/login?next=${encodeURIComponent('/dashboard/profile')}`

  async function handleLogout() {
    setSigningOut(true)
    await supabase.auth.signOut()
    setUser(null)
    setUsername(null)
    setSigningOut(false)
    router.push('/search')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-800 bg-black/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-7">
          <Link
            href="/search"
            className="text-lg font-black tracking-tight text-white shrink-0"
          >
            PULL UP
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider text-neutral-300"
          >
            {LEFT_NAV_LINKS.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition ${
                    isActive ? 'text-white underline underline-offset-4' : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
            <Link
              href={becomeAvailableHref}
              className={`transition ${
                pathname === '/dashboard/profile'
                  ? 'text-white underline underline-offset-4'
                  : 'hover:text-white'
              }`}
            >
              Become Available
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider">
          <Link
            href={becomeAvailableHref}
            className="hidden sm:inline-block text-neutral-300 hover:text-white transition"
          >
            Become Available
          </Link>

          {user ? (
            <>
              {username && (
                <span className="hidden lg:inline-block text-neutral-400 normal-case font-semibold">
                  @{username}
                </span>
              )}
              <Link
                href="/dashboard/profile"
                className={`transition ${
                  pathname === '/dashboard/profile'
                    ? 'text-white underline underline-offset-4'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Profile
              </Link>
              <Link
                href="/dashboard"
                className="rounded-lg bg-white px-3.5 py-2 font-bold text-black hover:bg-neutral-200 transition"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="text-neutral-300 hover:text-white transition disabled:opacity-50 cursor-pointer"
              >
                {signingOut ? 'Logging Out...' : 'Log Out'}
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
                className="rounded-lg bg-white px-3.5 py-2 font-bold text-black hover:bg-neutral-200 transition"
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
