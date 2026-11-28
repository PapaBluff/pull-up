'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LEFT_NAV_TABS = [
  { href: '/about', label: 'About Papa Bluff' },
  { href: '/faq', label: 'FAQ' },
  { href: '/press', label: 'Press' },
  { href: '/advertise', label: 'Advertise' },
]

const LEGAL_LINKS = [
  { href: '/contact', label: 'Contact Us' },
  { href: '/terms', label: 'Terms of Use' },
  { href: '/privacy', label: 'Privacy Policy' },
]

export default function InfoShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top Bar */}
      <header className="w-full border-b border-neutral-900">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="text-lg font-extrabold tracking-tight">
            PULL UP
          </Link>
          <div className="flex items-center gap-5 text-xs font-semibold uppercase tracking-wider">
            <Link href="/search" className="text-neutral-400 hover:text-white transition">
              Explore
            </Link>
            <Link href="/dashboard" className="text-neutral-400 hover:text-white transition">
              Your Bookings
            </Link>
          </div>
        </div>
      </header>

      {/* Main Two-Column Content */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-10">
        {/* Left Navigation Menu */}
        <aside className="space-y-6">
          <nav className="flex flex-row md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0">
            {LEFT_NAV_TABS.map((tab) => {
              const active = pathname === tab.href
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition ${
                    active
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:bg-neutral-900 hover:text-white'
                  }`}
                >
                  {tab.label}
                </Link>
              )
            })}
          </nav>

          <div className="hidden md:block border-t border-neutral-900 pt-4 space-y-1.5">
            {LEGAL_LINKS.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-xl px-4 py-2 text-xs font-medium transition ${
                    active
                      ? 'text-white font-bold bg-neutral-900'
                      : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
        </aside>

        {/* Right Article / Page Content */}
        <main className="max-w-2xl space-y-6">
          <div className="border-b border-neutral-800 pb-5">
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-neutral-400 mt-2">{subtitle}</p>}
          </div>
          <div className="space-y-5 text-sm leading-relaxed text-neutral-300">{children}</div>
        </main>
      </div>

      {/* Sitewide Footer */}
      <footer className="border-t border-neutral-900 py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div>© {new Date().getFullYear()} Papa Bluff · PULL UP</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/about" className="hover:text-white transition">
              About
            </Link>
            <Link href="/faq" className="hover:text-white transition">
              FAQ
            </Link>
            <Link href="/contact" className="hover:text-white transition">
              Contact Us
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Use
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}