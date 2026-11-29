'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const [userId, setUserId] = useState<string | null>(null)
  const [incomingCount, setIncomingCount] = useState(0)

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null

    async function initNav() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setUserId(null)
        setIncomingCount(0)
        return
      }

      setUserId(user.id)

      const fetchIncomingCount = async () => {
        const { count } = await supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .eq('creator_id', user.id)
          .in('status', ['requested', 'pending_payment', 'escrow_held'])

        setIncomingCount(count || 0)
      }

      await fetchIncomingCount()

      channel = supabase
        .channel(`nav-dispatch-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'bookings',
            filter: `creator_id=eq.${user.id}`,
          },
          () => {
            fetchIncomingCount()
          }
        )
        .subscribe()
    }

    initNav()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      initNav()
    })

    return () => {
      subscription.unsubscribe()
      if (channel) supabase.removeChannel(channel)
    }
  }, [supabase])

  async function handleSignOut() {
    await supabase.auth.signOut()
    setUserId(null)
    setIncomingCount(0)
    router.push('/')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-900 bg-black/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="text-xl font-black tracking-tight text-white">
          PULL UP
        </Link>

        <nav className="flex items-center gap-5 sm:gap-6 text-xs font-semibold uppercase tracking-wider">
          <Link
            href="/search"
            className={`transition ${
              pathname === '/search' ? 'text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Explore
          </Link>

          <Link
            href="/dashboard/profile"
            className={`transition ${
              pathname === '/dashboard/profile'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Become Available
          </Link>

          {userId ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 font-bold text-black hover:bg-neutral-200 transition"
              >
                <span>Dashboard</span>
                {incomingCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-black">
                    {incomingCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="hidden sm:inline-block text-neutral-500 hover:text-white transition"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-neutral-300 hover:text-white transition">
                Log In
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-white px-4 py-2 font-bold text-black hover:bg-neutral-200 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}