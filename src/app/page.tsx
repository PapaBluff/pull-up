"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";

const CITIES = ["Atlanta", "Augusta"];

const FEATURE_TILES = [
  "Public venues only",
  "Verified local hosts",
  "Set your own rate",
  "Instant booking",
  "Zero flakiness",
  "Birthday & VIP crews",
];

const QUICK_TAGS = [
  "Club Tonight",
  "Local Host",
  "Birthday Crew",
  "Content Creator",
  "Event Guide",
  "Bar Crawl",
];

export default function HomePage() {
  const router = useRouter();
  const [selectedCity, setSelectedCity] = useState("Atlanta");
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedCity) params.set("city", selectedCity);
    router.push(`/explore?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#070708] text-white selection:bg-[#FF1493] selection:text-white">
      {/* Top Hairline Masthead */}
      <header className="border-b border-neutral-800 px-6 py-4 lg:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-sm font-black tracking-[0.22em] text-white uppercase"
            >
              Pull Up
            </Link>
            <nav className="hidden sm:flex items-center gap-5 text-xs uppercase tracking-widest text-neutral-400">
              <Link href="/explore" className="hover:text-white transition">
                Explore
              </Link>
              <Link href="/signup" className="hover:text-white transition">
                Host
              </Link>
              <Link href="/safety" className="hover:text-white transition">
                Safety
              </Link>
            </nav>
          </div>
          <Link
            href="/signup"
            className="text-xs font-bold uppercase tracking-widest text-[#FF1493] hover:text-pink-400 transition"
          >
            Join Free →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 lg:px-10">
        {/* Editorial Hero Header */}
        <section className="border-b border-[#FF1493]/60 pb-8 pt-12 lg:pt-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF1493]">
            Atlanta • Augusta, You're Invited
          </p>
          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h1 className="font-serif text-5xl font-bold leading-none tracking-tight text-white sm:text-6xl lg:text-7xl">
              See you outside.
            </h1>
            <p className="text-xs text-neutral-400 sm:pb-1">
              Local hosts • Real rooms • No group chat required
            </p>
          </div>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-neutral-300">
            Book a verified local host for your night out in Atlanta or
            Augusta—or get paid to host the spots you're already going to.
          </p>
        </section>

        {/* Main 2-Column Editorial Split */}
        <section className="grid border-b border-neutral-800 lg:grid-cols-12">
          {/* Left Column: Poster / Visual Card */}
          <div className="flex items-center justify-center border-b border-neutral-800 py-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:pr-10">
            <div className="relative aspect-[4/5] w-full max-w-sm overflow-hidden border border-[#FF1493]/40 bg-neutral-950 p-6 flex flex-col justify-between">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-50"
                style={{ backgroundImage: "url('/images/hero-nightlife.jpg')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/70" />

              <div className="relative z-10 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF1493]">
                <span>{selectedCity} Nightlife</span>
                <span>Live Dispatch</span>
              </div>

              <div className="relative z-10">
                <p className="font-serif text-4xl font-bold leading-[0.95] text-white">
                  TAP INTO
                  <br />
                  THE ROOM.
                </p>
                <p className="mt-3 text-xs text-neutral-300">
                  Skip waiting on flaky friends. Walk in with someone who knows
                  the city.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-white/15 pt-4 text-[10px] font-bold uppercase tracking-widest text-neutral-300">
                  <span>Public Venues</span>
                  <span className="text-right text-[#FF1493]">Set Your Rate</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Details, Grid, & Dual-Sided Cards */}
          <div className="py-10 lg:col-span-7 lg:pl-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF1493]">
              #PullUpTonight • {selectedCity}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold leading-tight text-white sm:text-4xl">
              Your Night, Hosted.
            </h2>
            <p className="mt-2 text-xs text-neutral-400">
              Verified local hosts • Atlanta & Augusta • Public
              venues only
            </p>

            {/* 2x3 Hairline Feature Grid */}
            <div className="mt-6 grid grid-cols-2 gap-px border border-[#FF1493]/35 bg-[#FF1493]/35">
              {FEATURE_TILES.map((item) => (
                <div
                  key={item}
                  className="bg-[#070708] px-3.5 py-2.5 text-xs text-neutral-200"
                >
                  {item}
                </div>
              ))}
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="mt-6 flex gap-2">
              <div className="flex flex-1 items-center border border-neutral-700 bg-neutral-950 px-3 focus-within:border-[#FF1493] transition">
                <Search className="h-4 w-4 text-neutral-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search hosts or vibes in ${selectedCity}...`}
                  className="w-full bg-transparent px-3 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="bg-[#FF1493] px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-pink-500 transition"
              >
                Go
              </button>
            </form>

            {/* Primary Demand CTA */}
            <Link
              href={`/explore?city=${encodeURIComponent(selectedCity)}`}
              className="mt-4 flex w-full items-center justify-center gap-2 bg-[#FF1493] py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
            >
              Explore Hosts in {selectedCity}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {/* Two-Sided Split Cards */}
            <div className="mt-8 space-y-4">
              <p className="text-xs font-bold text-white">How Pull Up works</p>

              {/* Demand Box */}
              <div className="border border-neutral-800 bg-neutral-950/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Book a Local Host
                  </span>
                  <span className="text-[11px] uppercase tracking-widest text-neutral-400">
                    Going Out
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                  Visiting the city, celebrating a birthday, or ready to go out
                  tonight? Browse verified locals and lock in your spot at a
                  public venue.
                </p>
              </div>

              {/* Supply Box */}
              <div className="border border-[#FF1493]/70 bg-[#FF1493]/[0.04] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Get Paid to Host
                  </span>
                  <span className="text-xs font-bold text-[#FF1493]">
                    Your Rate
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neutral-300">
                  You're already outside. Set your own hourly or flat rate,
                  choose your nights, and get paid to show travelers and locals
                  around the room.
                </p>
                <div className="mt-3 border border-[#FF1493]/30 bg-black/50 p-3 text-[11px] text-neutral-300">
                  <p className="font-bold text-[#FF1493]">
                    Strict Safety Standard • Public Venues Only
                  </p>
                  <p className="mt-1 leading-relaxed text-neutral-400">
                    Every booking takes place at verified public lounges, clubs,
                    or events. No private residences.
                  </p>
                </div>
                <Link
                  href="/signup"
                  className="mt-4 flex w-full items-center justify-center bg-[#FF1493] py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white hover:bg-pink-500 transition"
                >
                  Create Your Host Profile
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Interactive Selector Section */}
        <section className="grid gap-10 border-b border-neutral-800 py-14 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF1493]">
              Live in Georgia
            </p>
            <h2 className="mt-2 font-serif text-4xl font-bold leading-tight text-white">
              Find your
              <br />
              crew.
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-neutral-400">
              Pick your city and jump straight into available hosts, birthday
              crews, and nightlife guides.
            </p>

            {/* City Toggle */}
            <div className="mt-5 flex gap-2">
              {CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={`border px-4 py-2 text-[11px] font-bold uppercase tracking-widest transition ${
                    selectedCity === city
                      ? "border-[#FF1493] bg-[#FF1493] text-white"
                      : "border-neutral-700 bg-transparent text-neutral-400 hover:border-white hover:text-white"
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Right Quick-Select Grid */}
          <div className="lg:col-span-7">
            <div className="border border-neutral-800 bg-neutral-950 p-6">
              <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-400">
                Choose a vibe to browse in {selectedCity}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {QUICK_TAGS.map((tag) => (
                  <Link
                    key={tag}
                    href={`/explore?city=${encodeURIComponent(selectedCity)}&q=${encodeURIComponent(tag)}`}
                    className="border border-neutral-800 bg-[#070708] px-3 py-3 text-center text-xs font-bold text-neutral-200 hover:border-[#FF1493] hover:text-[#FF1493] transition"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Pink Strip Callout */}
        <section className="my-10 flex flex-col items-start justify-between gap-3 border-l-4 border-[#FF1493] bg-neutral-950 px-5 py-4 sm:flex-row sm:items-center">
          <div className="text-xs text-neutral-300">
            <span className="font-bold text-white">Stay in the loop.</span>{" "}
            New hosts are joining in Atlanta & Augusta every week.
          </div>
          <Link
            href="/signup"
            className="text-xs font-bold text-[#FF1493] underline underline-offset-4 hover:text-pink-400"
          >
            Become a founding host
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-900 px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-neutral-500 sm:flex-row">
          <span className="font-black tracking-[0.2em] text-white uppercase">
            Pull Up
          </span>
          <div className="flex flex-wrap gap-6">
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
          <span>© {new Date().getFullYear()} Pull Up</span>
        </div>
      </footer>
    </div>
  );
}
