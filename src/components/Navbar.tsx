'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LEFT_NAV_LINKS = [
  { href: '/search', label: 'Explore' },
  { href: '/dashboard/profile', label: 'Become Available' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
]

export default function Navbar() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-800 bg-black/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="text-lg font-black tracking-tight text-white shrink-0"
          >
            PULL UP
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider text-neutral-300"
          >
            {LEFT_NAV_LINKS.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition ${
                    active ? 'text-white underline underline-offset-4' : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider">
          <Link
            href="/dashboard/profile"
            className="hidden sm:inline-block text-neutral-300 hover:text-white transition"
          >
            Become Available
          </Link>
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
        </div>
      </div>
    </header>
  )
}