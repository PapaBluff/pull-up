'use client'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import CreatorReviewsSection from '@/components/CreatorReviewsSection'
import ProfileCard, { SharedProfileData } from '@/components/ProfileCard'
import PhotoLightbox from '@/components/PhotoLightbox'

interface CreatorProfile extends SharedProfileData {
  tagline?: string | null
  completed_count?: number | null
  services?: Array<{ title: string; price: number }> | null
  gallery_urls?: string[] | null
  photos?: string[] | null
}

type ProfileTab = 'about' | 'services' | 'reviews' | 'photos'

export default function CreatorStorefrontPage() {
  const params = useParams<{ username: string }>()
  const searchParams = useSearchParams()
  const rawUsername = params?.username || ''
  const cleanUsername = decodeURIComponent(rawUsername).replace(/^@/, '')

  const [creator, setCreator] = useState<CreatorProfile | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>('about')
  const [customServices, setCustomServices] = useState<Array<{ title: string; price: number }>>([])
  const [newServiceTitle, setNewServiceTitle] = useState('')
  const [newServicePrice, setNewServicePrice] = useState('0')
  const [savingServices, setSavingServices] = useState(false)
  const [serviceNotice, setServiceNotice] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setIsAuthenticated(Boolean(data.user))
        setCurrentUserId(data.user?.id ?? null)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setIsAuthenticated(Boolean(session?.user))
        setCurrentUserId(session?.user?.id ?? null)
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
        const typed = data as CreatorProfile
        setCreator(typed)
        if (Array.isArray(typed.services)) {
          setCustomServices(typed.services)
        }
      }
      setLoading(false)
    }

    loadCreator()
  }, [cleanUsername])

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
        LOADING Profile...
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
          Explore
        </Link>
      </div>
    )
  }

  const displayName = (creator.full_name || creator.username || 'PULL UP Member').toUpperCase()
  const firstName = (creator.full_name || creator.username || 'MEMBER').split(' ')[0].toUpperCase()
  const baseRate = Number(creator.hourly_rate || 0)
  const isOpenRate = baseRate <= 0
  const quoteText =
    creator.tagline ||
    creator.bio ||
    'Available for in-person appearances, sessions, and custom bookings.'
  const completedCount = Number(creator.completed_count || 0)
  const isOwner = Boolean(currentUserId && currentUserId === creator.id)
  const eventTitle = searchParams.get('eventTitle') || ''
  const eventDate = searchParams.get('eventDate') || ''
  const bookingParams = new URLSearchParams({ creatorId: creator.id })
  if (eventTitle) bookingParams.set('eventTitle', eventTitle)
  if (eventDate) bookingParams.set('eventDate', eventDate)
  const targetBookingUrl = `/dashboard/book?${bookingParams.toString()}`
  const requestToBookHref = isAuthenticated
    ? targetBookingUrl
    : `/login?next=${encodeURIComponent(targetBookingUrl)}`

  const services =
    customServices.length > 0
      ? customServices
      : Array.isArray(creator.services) && creator.services.length > 0
      ? creator.services
      : isOpenRate
      ? [
          { title: 'Companion Pull Up (Event / Hangout)', price: 0 },
          { title: 'Custom Request / Collaboration', price: 0 },
        ]
      : [
          { title: 'Standard Session (1 Hr)', price: baseRate },
          { title: 'Event / Group Booking (2 Hrs)', price: Math.round(baseRate * 1.75) },
          { title: 'Quick Appearance', price: Math.max(25, Math.round(baseRate * 0.75)) },
        ]

  const _unusedServicesBlock =
    Array.isArray(creator.services) && creator.services.length > 0
      ? creator.services
      : isOpenRate
      ? [
          { title: 'Companion Pull Up (Event / Hangout)', price: 0 },
          { title: 'Custom Request / Collaboration', price: 0 },
        ]
      : [
          { title: 'Standard Session (1 Hr)', price: baseRate },
          { title: 'Event / Group Booking (2 Hrs)', price: Math.round(baseRate * 1.75) },
          { title: 'Quick Appearance', price: Math.max(25, Math.round(baseRate * 0.75)) },
        ]


  async function persistServices(nextList: Array<{ title: string; price: number }>) {
    if (!creator || !isOwner) return
    setSavingServices(true)
    setServiceNotice(null)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ services: nextList })
      .eq('id', creator.id)

    if (!error) {
      setCustomServices(nextList)
      setCreator((prev) => (prev ? { ...prev, services: nextList } : prev))
      setServiceNotice('Services updated.')
    } else {
      setServiceNotice(error.message)
    }
    setSavingServices(false)
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault()
    const cleanTitle = newServiceTitle.trim()
    if (!cleanTitle) return
    const cleanPrice = Math.max(0, Number(newServicePrice) || 0)
    const nextList = [...services, { title: cleanTitle, price: cleanPrice }]
    setNewServiceTitle('')
    setNewServicePrice('0')
    await persistServices(nextList)
  }

  async function handleDeleteService(indexToRemove: number) {
    const nextList = services.filter((_, idx) => idx !== indexToRemove)
    await persistServices(nextList)
  }

  const photos =
    Array.isArray(creator.gallery_urls) && creator.gallery_urls.length > 0
      ? creator.gallery_urls
      : creator.avatar_url
      ? [creator.avatar_url]
      : []

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
<main className="w-full max-w-4xl mx-auto px-6 py-10 space-y-10">
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pb-8 border-b border-neutral-900">
          <div className="md:col-span-5">
            <ProfileCard
              profile={creator}
              editable={isOwner}
              showPrivateDetails={isOwner}
              onProfileUpdated={(updated) =>
                setCreator((prev) => (prev ? { ...prev, ...updated } : prev))
              }
            />
          </div>

          <div className="md:col-span-7 rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Storefront & Dispatch
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {displayName}
                </h1>
                <span className="rounded-full border border-neutral-700 bg-black px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
                  {isOpenRate ? 'Open Rate · Companion' : `${baseRate}/hr`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {creator.city && (
                  <span className="rounded-full border border-neutral-800 px-2.5 py-0.5 text-neutral-300">
                    {creator.city}
                  </span>
                )}
                {creator.category && (
                  <span className="rounded-full border border-neutral-800 px-2.5 py-0.5 uppercase text-neutral-300">
                    {creator.category}
                  </span>
                )}
                {creator.stripe_account_id && (
                  <span className="rounded-full border border-emerald-800 bg-emerald-950/60 px-2.5 py-0.5 font-bold uppercase tracking-wider text-emerald-400">
                    ✓ Payouts Verified
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-neutral-300">
              <span>{completedCount > 0 ? `${completedCount} completed Pull Ups` : 'Active on PULL UP'}</span>
              {eventTitle && (
                <>
                  <span>·</span>
                  <span className="text-emerald-400">Booking for: {eventTitle}</span>
                </>
              )}
            </div>

            <p className="text-sm text-neutral-200 leading-relaxed">
              {quoteText}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {isOwner ? (
                <>
                  <Link
                    href="/dashboard/profile"
                    className="inline-block rounded-xl bg-white px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                  >
                    EDIT Profile & RATE
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-block rounded-xl border border-neutral-700 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
                  >
                    Open Hub & Bookings
                  </Link>
                </>
              ) : (
                <Link
                  href={requestToBookHref}
                  className="inline-block rounded-xl bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                >
                  {isOpenRate ? 'PULL UP / CONNECT' : `REQUEST TO BOOK (${baseRate}/HR)`}
                </Link>
              )}
            </div>
          </div>
        </section>

        <div className="flex items-center gap-6 border-b border-neutral-900 text-xs font-semibold">
          {(
            [
              { id: 'about', label: 'About' },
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

        {(activeTab === 'about' || activeTab === 'services' || activeTab === 'reviews') && (
          <section className="space-y-2 pb-8 border-b border-neutral-900">
            <h2 className="text-xs font-semibold text-neutral-400">
              About {creator.full_name || creator.username || 'member'}
            </h2>
            <p className="text-sm text-neutral-200 leading-relaxed max-w-2xl">
              {creator.bio ||
                `${creator.full_name || creator.username} is available on PULL UP for booked sessions, events, and custom requests.`}
            </p>
          </section>
        )}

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
                  <span className="font-bold text-neutral-200">{service.price > 0 ? `From ${service.price}` : 'Open / Free'}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'about' && photos.length > 0 && (
          <section className="space-y-4 pb-8 border-b border-neutral-900">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-neutral-400">
                Photos ({photos.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('photos')}
                className="text-xs font-semibold text-neutral-400 hover:text-white transition cursor-pointer"
              >
                View All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {photos.slice(0, 6).map((src, idx) => (
                <button
                  key={`preview-${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative overflow-hidden rounded-2xl border border-neutral-800 cursor-pointer text-left"
                >
                  <img
                    src={src}
                    alt={`${displayName} photo ${idx + 1}`}
                    className="h-44 w-full object-cover transition group-hover:scale-[1.02]"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'photos' && (
          <section className="space-y-4 pb-8 border-b border-neutral-900">
            <h2 className="text-xs font-semibold text-neutral-400">
              Photos
            </h2>
            {photos.length === 0 ? (
              <p className="text-sm text-neutral-400">No gallery photos uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {photos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative overflow-hidden rounded-2xl border border-neutral-800 cursor-pointer text-left"
                  >
                    <img
                      src={src}
                      alt={`${displayName} photo ${idx + 1}`}
                      className="h-48 w-full object-cover transition group-hover:scale-[1.02]"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {(activeTab === 'about' || activeTab === 'reviews') && (
          <section className="space-y-4">
            <h2 className="text-xs font-semibold text-neutral-400">
              Reviews (verified pull ups only)
            </h2>
            <CreatorReviewsSection creatorId={creator.id} />
          </section>
        )}
            </main>
      <PhotoLightbox
        photos={photos}
        activeIndex={lightboxIndex}
        altPrefix={displayName}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  )
}
