import Link from 'next/link'

const FOOTER_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/safety', label: 'Safety' },
  { href: '/advertise', label: 'Advertise' },
  { href: '/press', label: 'Press' },
  { href: '/contact', label: 'Contact' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
]

export default function Footer() {
  return (
    <footer className="border-t border-neutral-900 bg-black">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Link
              href="/"
              className="text-sm font-black uppercase tracking-tight text-white"
            >
              PULL UP
            </Link>
            <p className="mt-1 text-xs text-neutral-400">
              In-person talent, creators, and on-demand appearances.
            </p>
            <p className="mt-2 text-[11px] text-neutral-600">
              © {new Date().getFullYear()} Papa Bluff · PULL UP
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
