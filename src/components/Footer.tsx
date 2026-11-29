import Link from 'next/link'

const FOOTER_LINKS = [
  { href: '/search', label: 'Explore' },
  { href: '/dashboard/profile', label: 'Become Available' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/advertise', label: 'Advertise' },
  { href: '/press', label: 'Press' },
  { href: '/contact', label: 'Contact' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
]

export default function Footer() {
  return (
    <footer className="border-t border-neutral-900 bg-black text-neutral-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="text-base font-black tracking-tight text-white">
            PULL UP
          </Link>
          <p className="mt-1 text-xs text-neutral-500">
            In-person talent, creators, and on-demand appearances.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold uppercase tracking-wider">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-neutral-400 hover:text-white transition"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}