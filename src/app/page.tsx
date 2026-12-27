"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

const CATEGORIES = [
  {
    title: "GO OUT",
    query: "go out",
    items: [
      "Need somebody to hit the club with?",
      "Need a plus-one?",
      "Need somebody to go to the concert?",
    ],
  },
  {
    title: "MAKE SOMETHING",
    query: "content",
    items: [
      "Need a cameraman?",
      "Need somebody to shoot content?",
      "Need a creative partner?",
    ],
  },
  {
    title: "DO SOMETHING ELSE",
    query: "",
    items: [
      "Got something in mind?",
      "Looking for somebody to help?",
      "Need an extra person?",
    ],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#070708] text-white selection:bg-[#FF1493] selection:text-white">
      {/* Top Hairline Masthead */}
      <header className="border-b border-neutral-800 px-6 py-4 lg:px-10">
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

      <main className="mx-auto max-w-5xl px-6 lg:px-10">
        {/* Hero Section */}
        <section className="border-b border-[#FF1493]/60 py-16 lg:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF1493]">
            PULL UP.
          </p>
          <h1 className="mt-3 font-serif text-5xl font-bold leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
            YOU OUTSIDE OR WHAT?
          </h1>

          <div className="mt-8 max-w-xl space-y-4 text-base leading-relaxed text-neutral-300">
            <p>Everybody keeps saying they need somebody to go with.</p>
            <p>
              Somebody to hit the club with. Somebody to take pictures. Somebody
              to record. Somebody to pull up to the function.
            </p>
            <p className="text-white">Okay. We fixed that.</p>
            <p className="font-bold text-white">
              Find somebody. Make a plan. Pull up.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 bg-[#FF1493] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
            >
              Find Somebody
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 border border-neutral-600 bg-transparent px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:border-[#FF1493] hover:text-[#FF1493] transition"
            >
              Get Paid to Pull Up
            </Link>
          </div>
        </section>

        {/* WHAT YOU TRYNA DO? */}
        <section className="border-b border-neutral-800 py-16 lg:py-20">
          <h2 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
            WHAT YOU TRYNA DO?
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-400">
            You don't need a whole explanation. Just tell us what
            you're looking for.
          </p>

          <div className="mt-10 grid gap-px border border-neutral-800 bg-neutral-800 md:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.title}
                className="flex flex-col justify-between bg-[#070708] p-6"
              >
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1493]">
                    {cat.title}
                  </h3>
                  <ul className="mt-5 space-y-3 text-sm text-neutral-300">
                    {cat.items.map((item) => (
                      <li key={item} className="leading-snug">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 bg-[#FF1493] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
            >
              Find Your Person
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* YOU GOT TWO HANDS AND TWO FEET? */}
        <section className="border-b border-neutral-800 py-16 lg:py-20">
          <div className="border border-[#FF1493]/70 bg-[#FF1493]/[0.04] p-8 sm:p-12">
            <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              YOU GOT TWO HANDS AND TWO FEET?
            </h2>

            <div className="mt-6 max-w-xl space-y-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
              <p className="font-bold text-white">
                You can get paid to pull up.
              </p>
              <p>
                Somebody needs a cameraman. Somebody needs a plus-one. Somebody
                needs an extra person at an event.
              </p>
              <p>Why you sitting at home?</p>
              <p className="text-white">
                Make a profile. Find opportunities. Get booked.
              </p>
            </div>

            <div className="mt-8">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 bg-[#FF1493] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
              >
                Get Paid
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* THE INTERNET GOT ENOUGH PEOPLE ON IT. */}
        <section className="border-b border-neutral-800 py-16 lg:py-20">
          <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            THE INTERNET GOT ENOUGH PEOPLE ON IT.
          </h2>

          <div className="mt-6 max-w-xl space-y-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
            <p className="font-bold text-white">Let's meet some in real life.</p>
            <p>
              Pull Up connects people who need somebody with people who are
              willing to show up.
            </p>
            <p>No complicated explanation.</p>
            <p className="pt-2 text-white">You looking for somebody? Find them.</p>
            <p className="text-[#FF1493] font-bold">You available? Get paid.</p>
          </div>
        </section>

        {/* DON'T SAY NOBODY INVITED YOU. */}
        <section className="py-16 lg:py-24">
          <h2 className="font-serif text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
            DON'T SAY NOBODY INVITED YOU.
          </h2>
          <p className="mt-4 text-base text-neutral-300">
            You got Pull Up now.
          </p>

          <div className="mt-8">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 bg-[#FF1493] px-8 py-4 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
            >
              Find Somebody
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-900 px-6 py-10 lg:px-10">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-black tracking-[0.22em] text-white uppercase">
              PULL UP.
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              The right people. The right place. The right time.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-neutral-500">
            <Link href="/about" className="hover:text-white transition">
              About
            </Link>
            <Link href="/safety" className="hover:text-white transition">
              Safety
            </Link>
            <Link href="/faq" className="hover:text-white transition">
              FAQ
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
    </div>
  );
}

