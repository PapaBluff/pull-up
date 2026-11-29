'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import CreatorReviewsSection from '@/components/CreatorReviewsSection'

interface CreatorProfile {
  id: string
  username: string | null
  full_name: string | null
  bio: string | null
  tagline?: string | null
  city: string | null
  category: string | null
  hourly_rate: number | null
  avatar_url: string | null
  stripe_account_id?: string | null
  completed_count?: number | null
  services?: Array<{ title: string; price: number }> | null
  gallery_urls?: string[] | null
}

type ProfileTab = 'about' | 'services' | 'reviews' | 'photos'

export default function CreatorStorefrontPage() {
  const params = useParams<{ username: string }>()
  const rawUsername = params?.username || ''
  const cleanUsername = decodeURIComponent(rawUsername).replace(/^@/, '')

  const [creator, setCreator] = useState<CreatorProfile | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>('about')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setIsAuthenticated(Boolean(data.user))
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setIsAuthenticated(Boolean(session?.user))
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!cleanUsername) return

    async function loadCreator() {
      const supabase = createClient()
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .ilike('username', cleanUsername)
        .maybeSingle()

      if (data) {
        setCreator(data as CreatorProfile)
      }
      setLoading(false)
    }

    loadCreator()
  }, [cleanUsername])

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
        LOADING PROFILE...
      </div>
    )
  }

  if (!creator) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-6 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Profile not found</h1>
        <p className="text-sm text-neutral-400">
          No profile matched @{cleanUsername}.
        </p>
        <Link
          href="/search"
          className="rounded-xl bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-black"
        >
          EXPLORE
        </Link>
      </div>
    )
  }

  const displayName = (creator.full_name || creator.username || 'PULL UP Member').toUpperCase()
  const firstName = (creator.full_name || creator.username || 'MEMBER').split(' ')[0].toUpperCase()
  const baseRate = creator.hourly_rate ?? 150
  const quoteText =
    creator.tagline ||
    creator.bio ||
    'Available for in-person appearances, sessions, and custom bookings.'
  const completedCount = creator.completed_count ?? 34
  const targetBookingUrl = `/dashboard/book?creatorId=${creator.id}`
  const requestToBookHref = isAuthenticated
    ? targetBookingUrl
    : `/login?next=${encodeURIComponent(targetBookingUrl)}`

  const services =
    Array.isArray(creator.services) && creator.services.length > 0
      ? creator.services
      : [
          { title: 'Standard Session', price: baseRate },
          { title: 'Event / Group Booking', price: Math.round(baseRate * 1.75) },
          { title: 'Custom Experience', price: Math.max(50, Math.round(baseRate * 0.75)) },
        ]

  const photos =
    Array.isArray(creator.gallery_urls) && creator.gallery_urls.length > 0
      ? creator.gallery_urls
      : creator.avatar_url
      ? [creator.avatar_url]
      : []

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-neutral-900">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="text-lg font-black tracking-tight">
            PULL UP
          </Link>
          <div className="flex items-center gap-6 text-xs font-semibold uppercase tracking-wider">
            <Link href="/search" className="text-neutral-300 hover:text-white transition">
              Explore
            </Link>
            <Link href="/dashboard" className="text-neutral-300 hover:text-white transition">
              Account
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full max-w-4xl mx-auto px-6 py-10 space-y-10">
        {/* Profile Header Block */}
        <section className="flex flex-col sm:flex-row items-start gap-6 pb-8 border-b border-neutral-900">
          {creator.avatar_url ? (
            <img
              src={creator.avatar_url}
              alt={displayName}
              className="h-32 w-32 rounded-2xl object-cover border border-neutral-800 shrink-0"
            />
          ) : (
            <div className="h-32 w-32 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-3xl font-black text-neutral-400 shrink-0">
              {displayName.slice(0, 1)}
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {displayName}
              </h1>
              <p className="text-sm text-neutral-300 mt-0.5">
                {creator.city || 'Atlanta, Georgia'}
              </p>
              {creator.stripe_account_id && (
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mt-1">
                  Identity Verified
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-neutral-300">
              <span>★ 4.9 (28 reviews)</span>
              <span>·</span>
              <span>{completedCount} completed Pull Ups</span>
            </div>

            <blockquote className="text-sm italic text-neutral-200 leading-relaxed">
              “{quoteText}”
            </blockquote>

            <div className="pt-2">
              <Link
                href={requestToBookHref}
                className="inline-block rounded-xl bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
              >
                REQUEST TO BOOK
              </Link>
            </div>
          </div>
        </section>

        {/* Section Tabs */}
        <div className="flex items-center gap-6 border-b border-neutral-900 text-xs font-extrabold uppercase tracking-wider">
          {(
            [
              { id: 'about', label: 'ABOUT' },
              { id: 'services', label: 'SERVICES' },
              { id: 'reviews', label: 'REVIEWS' },
              { id: 'photos', label: 'PHOTOS' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3.5 border-b-2 transition ${
                  active
                    ? 'border-white text-white'
                    : 'border-transparent text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* About Section */}
        {(activeTab === 'about' || activeTab === 'services' || activeTab === 'reviews') && (
          <section className="space-y-2 pb-8 border-b border-neutral-900">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400">
              ABOUT {firstName}
            </h2>
            <p className="text-sm text-neutral-200 leading-relaxed max-w-2xl">
              {creator.bio ||
                `${creator.full_name || creator.username} is available on PULL UP for booked sessions, events, and custom requests.`}
            </p>
          </section>
        )}

        {/* Available Services */}
        {(activeTab === 'about' || activeTab === 'services') && (
          <section className="space-y-4 pb-8 border-b border-neutral-900">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400">
              AVAILABLE SERVICES
            </h2>

            <div className="divide-y divide-neutral-900 rounded-2xl border border-neutral-800 bg-neutral-950">
              {services.map((service) => (
                <div
                  key={service.title}
                  className="flex items-center justify-between px-5 py-4 text-sm"
                >
                  <span className="font-semibold text-white">{service.title}</span>
                  <span className="font-bold text-neutral-200">From ${service.price}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Photos Tab View */}
        {activeTab === 'photos' && (
          <section className="space-y-4 pb-8 border-b border-neutral-900">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400">
              PHOTOS
            </h2>
            {photos.length === 0 ? (
              <p className="text-sm text-neutral-400">No gallery photos uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {photos.map((src, idx) => (
                  <img
                    key={`${src}-${idx}`}
                    src={src}
                    alt={`${displayName} photo ${idx + 1}`}
                    className="h-48 w-full rounded-2xl object-cover border border-neutral-800"
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Reviews Section */}
        {(activeTab === 'about' || activeTab === 'reviews') && (
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-400">
              REVIEWS
            </h2>
            <CreatorReviewsSection creatorId={creator.id} />
          </section>
        )}
      </main>
    </div>
  )
}