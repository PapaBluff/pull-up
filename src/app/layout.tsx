import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "PULL UP. — The right people. The right place. The right time.",
  description:
    "Find somebody. Make a plan. Pull up. Connect with real people in your city for nightlife, content, and in-person experiences.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-[#070708]">
      <body className="min-h-screen bg-[#070708] text-white antialiased selection:bg-[#FF1493] selection:text-white">
        {/* Single Global Navbar */}
        <header className="border-b border-neutral-800 bg-[#070708] px-6 py-4 lg:px-10">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <Link
              href="/"
              className="text-sm font-black tracking-[0.22em] text-white uppercase"
            >
              PULL UP.
            </Link>
            <nav className="flex items-center gap-6 text-xs uppercase tracking-widest text-neutral-400">
              <Link href="/explore" className="hover:text-white transition">
                Explore
              </Link>
              <Link href="/safety" className="hover:text-white transition">
                Safety
              </Link>
              <Link
                href="/signup"
                className="font-bold text-[#FF1493] hover:text-pink-400 transition"
              >
                Get Paid →
              </Link>
            </nav>
          </div>
        </header>

        {children}

        {/* Single Global Footer */}
        <footer className="border-t border-neutral-900 bg-[#070708] px-6 py-10 lg:px-10">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-black tracking-[0.22em] text-white uppercase">
                PULL UP
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                The right people. The right place. The right time.
              </p>
              <p className="mt-2 text-xs text-neutral-600">
                © 2026 Papa Bluff · PULL UP
              </p>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-neutral-500">
              <Link href="/about" className="hover:text-white transition">
                About
              </Link>
              <Link href="/faq" className="hover:text-white transition">
                FAQ
              </Link>
              <Link href="/safety" className="hover:text-white transition">
                Safety
              </Link>
              <Link href="/advertise" className="hover:text-white transition">
                Advertise
              </Link>
              <Link href="/press" className="hover:text-white transition">
                Press
              </Link>
              <Link href="/contact" className="hover:text-white transition">
                Contact
              </Link>
              <Link href="/terms" className="hover:text-white transition">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-white transition">
                Privacy
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}


