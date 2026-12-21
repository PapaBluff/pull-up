'use client'

import { useState, useEffect, useMemo, useRef, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import PullUpChatThread from '@/components/PullUpChatThread'

const GO_CATEGORIES = [
  'Concerts',
  'Comedy',
  'Sports',
  'Nightlife',
  'Food',
  'Festivals',
  'Networking',
  'Travel',
]

const DO_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'creators', label: 'Content Creation' },
  { id: 'photography', label: 'Photography' },
  { id: 'videography', label: 'Videography' },
  { id: 'music', label: 'Music' },
  { id: 'business', label: 'Business' },
  { id: 'sports', label: 'Sports' },
  { id: 'home-help', label: 'Everyday Help' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'private-chef', label: 'Private Chef' },
  { id: 'catering', label: 'Catering' },
  { id: 'meal-prep', label: 'Meal Prep' },
  { id: 'food-dining', label: 'Food & Dining' },
  { id: 'social', label: 'Collaboration' },
]

type DispatchEvent = {
  id: string
  creator_id?: string | null
  mode: 'go' | 'do'
  title: string
  category: string
  event_date: string
  city: string
  looking_count: number
  max_spots?: number | null
  approved_count?: number
}

type TalentProfile = {
  id: string
  username: string | null
  full_name: string | null
  bio: string | null
  city: string | null
  avatar_url: string | null
  hourly_rate: number | null
  stripe_account_id: string | null
  category: string | null
  created_at: string | null
}

const METRO_CITY_HUBS = [
  { label: "Sandy Springs, GA", lat: 33.9304, lng: -84.3733 },
  { label: "Stonecrest, GA", lat: 33.7009, lng: -84.1021 },
  { label: "Decatur, GA", lat: 33.7748, lng: -84.2963 },
  { label: "Buckhead, GA", lat: 33.8389, lng: -84.3799 },
  { label: "Midtown Atlanta, GA", lat: 33.7838, lng: -84.3831 },
  { label: "East Point, GA", lat: 33.6796, lng: -84.4394 },
  { label: "College Park, GA", lat: 33.6534, lng: -84.4494 },
  { label: "Marietta, GA", lat: 33.9526, lng: -84.5499 },
  { label: "Alpharetta, GA", lat: 34.0754, lng: -84.2941 },
  { label: "Augusta, GA", lat: 33.4735, lng: -82.0105 },
]

function resolveMetroCity(lat: number, lng: number): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  let closestLabel = "All"
  let shortestMiles = Infinity

  for (const hub of METRO_CITY_HUBS) {
    const dLat = toRad(hub.lat - lat)
    const dLng = toRad(hub.lng - lng)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) *
        Math.cos(toRad(hub.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2)
    const miles = 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    if (miles < shortestMiles) {
      shortestMiles = miles
      closestLabel = hub.label
    }
  }

  return shortestMiles <= 25 ? closestLabel : "All"
}

function ExploreBoardContent({ basePath = '/' }: { basePath?: string }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const peopleSectionRef = useRef<HTMLElement | null>(null)

  const initialMode =
    searchParams.get('mode') === 'go'
      ? 'go'
      : searchParams.get('mode') === 'do'
      ? 'do'
      : null

  const [mode, setMode] = useState<'go' | 'do' | null>(initialMode)
  const [activeCard, setActiveCard] = useState<'go' | 'do' | 'make' | null>(initialMode)
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [goCategory, setGoCategory] = useState<string>('All')
  const [doCategory, setDoCategory] = useState<string>(searchParams.get('category') || 'all')
  const [selectedEvent, setSelectedEvent] = useState<DispatchEvent | null>(null)

  const [events, setEvents] = useState<DispatchEvent[]>([])
  const [profiles, setProfiles] = useState<TalentProfile[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [joinedEventIds, setJoinedEventIds] = useState<string[]>([])
  const [togglingEventId, setTogglingEventId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [showRequestForm, setShowRequestForm] = useState(false)
  const [requestTitle, setRequestTitle] = useState('')
  const [requestCategory, setRequestCategory] = useState('Concerts')
  const [requestDate, setRequestDate] = useState('This Weekend')
  const [requestMaxSpots, setRequestMaxSpots] = useState('')
  const [selectedCity, setSelectedCity] = useState<string>('All')
  const [requestCity, setRequestCity] = useState<string>('Midtown Atlanta, GA')
  const [detectingLocation, setDetectingLocation] = useState(false)
  const [gpsNotice, setGpsNotice] = useState<string | null>(null)
  const METRO_CITIES = [
    'All',
    'Sandy Springs, GA',
    'Stonecrest, GA',
    'Decatur, GA',
    'Midtown Atlanta, GA',
    'Buckhead, GA',
    'College Park, GA',
    'East Point, GA',
    'Marietta, GA',
    'Alpharetta, GA',
    'Augusta, GA',
  ]
  const [posting, setPosting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [postError, setPostError] = useState<string | null>(null)
  const [requestSent, setRequestSent] = useState(false)
  const [chatEvent, setChatEvent] = useState<DispatchEvent | null>(null)

  useEffect(() => {
    let active = true

    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return
      const uid = data.user?.id ?? null
      setUserId(uid)
      if (uid) {
        const { data: respRows } = await supabase
          .from("dispatch_event_responses")
          .select("event_id")
          .eq("user_id", uid)
        if (active && respRows) {
          setJoinedEventIds(respRows.map((r) => String(r.event_id)))
        }
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUserId(session?.user?.id ?? null)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase])

  useEffect(() => {
    let active = true

    async function loadData() {
      setLoading(true)

      const [eventsRes, profilesRes] = await Promise.all([
        supabase
          .from('dispatch_events')
          .select('id, creator_id, mode, title, category, event_date, city, looking_count, max_spots')
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('profiles')
          .select('id, username, full_name, bio, city, avatar_url, hourly_rate, stripe_account_id, category, created_at')
          .order('created_at', { ascending: false })
          .limit(40),
      ])

      if (!active) return

      if (!eventsRes.error && eventsRes.data) {
        const rawEvents = eventsRes.data as DispatchEvent[]
        const eventIds = rawEvents.map((e) => e.id)
        const approvedMap: Record<string, number> = {}
        const userJoinedRsvps: string[] = []

        if (eventIds.length > 0) {
          const { data: rsvpRows } = await supabase
            .from('event_rsvps')
            .select('event_id, guest_id, status')
            .in('event_id', eventIds)

          for (const row of rsvpRows || []) {
            if (row.status === 'approved') {
              approvedMap[row.event_id] = (approvedMap[row.event_id] || 0) + 1
            }
            if (userId && row.guest_id === userId && row.status !== 'declined') {
              userJoinedRsvps.push(row.event_id)
            }
          }
        }

        setEvents(
          rawEvents.map((e) => ({
            ...e,
            approved_count: approvedMap[e.id] || 0,
          }))
        )
        if (userJoinedRsvps.length > 0) {
          setJoinedEventIds((prev) => Array.from(new Set([...prev, ...userJoinedRsvps])))
        }
      }

      if (!profilesRes.error && profilesRes.data) {
        setProfiles(profilesRes.data as TalentProfile[])
      }

      setLoading(false)
    }

    loadData()

    return () => {
      active = false
    }
  }, [supabase])

  function detectIntentCard(text: string): 'go' | 'do' | 'make' {
    const q = text.toLowerCase();
    // Check MAKE action verbs first so "create a concert" or "film a party" routes to MAKE
    if (/\b(make|create|build|produce|organize|plan|host|launch|film|shoot|photo|photograph|video|music|studio|podcast|collab|collaborate|content|record|design|edit|write|direct)\b/.test(q)) {
      return 'make';
    }
    if (/\b(go|attend|visit|concert|show|festival|game|club|bar|dinner|lunch|coffee|brunch|party|movie|hang|event|trip|night out)\b/.test(q)) {
      return 'go';
    }
    return 'do';
  }

  function selectMode(nextMode: 'go' | 'do') {
    setMode(nextMode)
    setActiveCard(nextMode)
    setSelectedEvent(null)
    setShowRequestForm(false)
    setRequestSent(false)
    setPostError(null)
    setRequestCategory(nextMode === 'go' ? 'Concerts' : 'Content Creation')
    const params = new URLSearchParams(searchParams.toString())
    params.set('mode', nextMode)
    router.replace(`${basePath}?${params.toString()}`)
  }


  async function handleToggleInterest(evt: DispatchEvent) {
    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(`${basePath}?mode=${evt.mode}`)}`)
      return
    }
    if (evt.creator_id === userId || togglingEventId === evt.id) return

    setTogglingEventId(evt.id)
    const alreadyJoined = joinedEventIds.includes(evt.id)

    const isFull =
      typeof evt.max_spots === "number" &&
      evt.max_spots > 0 &&
      (evt.approved_count ?? 0) >= evt.max_spots

    if (!alreadyJoined && isFull) {
      setTogglingEventId(null)
      return
    }

    if (alreadyJoined) {
      await supabase
        .from("event_rsvps")
        .delete()
        .eq("event_id", evt.id)
        .eq("guest_id", userId)

      const { error } = await supabase
        .from("dispatch_event_responses")
        .delete()
        .eq("event_id", evt.id)
        .eq("user_id", userId)

      if (!error) {
        setJoinedEventIds((prev) => prev.filter((id) => id !== evt.id))
        setEvents((prev) =>
          prev.map((item) =>
            item.id === evt.id
              ? { ...item, looking_count: Math.max(1, item.looking_count - 1) }
              : item
          )
        )
        if (selectedEvent?.id === evt.id) {
          setSelectedEvent((prev) =>
            prev ? { ...prev, looking_count: Math.max(1, prev.looking_count - 1) } : null
          )
        }
      }
    } else {
      await supabase
        .from("event_rsvps")
        .upsert(
          {
            event_id: evt.id,
            guest_id: userId,
            status: "pending",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "event_id,guest_id" }
        )

      const { error } = await supabase
        .from("dispatch_event_responses")
        .insert({ event_id: evt.id, user_id: userId })

      if (!error) {
        setJoinedEventIds((prev) => [...prev, evt.id])
        setEvents((prev) =>
          prev.map((item) =>
            item.id === evt.id
              ? { ...item, looking_count: item.looking_count + 1 }
              : item
          )
        )
        if (selectedEvent?.id === evt.id) {
          setSelectedEvent((prev) =>
            prev ? { ...prev, looking_count: prev.looking_count + 1 } : null
          )
        }
      }
    }

    setTogglingEventId(null)
  }

  
  function handleDetectGpsCity() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGpsNotice("GPS unavailable on this browser.")
      return
    }
    setDetectingLocation(true)
    setGpsNotice(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const resolved = resolveMetroCity(pos.coords.latitude, pos.coords.longitude)
        setSelectedCity(resolved)
        if (resolved !== "All") {
          setRequestCity(resolved)
          setGpsNotice(`Located near ${resolved}`)
        } else {
          setGpsNotice("Outside metro hubs — showing all cities")
        }
        setDetectingLocation(false)
      },
      () => {
        setGpsNotice("Location permission denied — pick a city below.")
        setDetectingLocation(false)
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  function handleSelectEvent(evt: DispatchEvent) {
    if (userId && evt.creator_id === userId) return
    setSelectedEvent(evt)
    setDoCategory("all")
    requestAnimationFrame(() => {
      peopleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  async function handleDeleteOwnEvent(evtId: string) {
    if (!userId) return
    setDeletingId(evtId)

    const { error } = await supabase
      .from('dispatch_events')
      .delete()
      .eq('id', evtId)
      .eq('creator_id', userId)

    if (!error) {
      setEvents((prev) => prev.filter((item) => item.id !== evtId))
      if (selectedEvent?.id === evtId) {
        setSelectedEvent(null)
      }
    }

    setDeletingId(null)
  }

  const filteredProfiles = useMemo(() => {
    const matched = profiles.filter((person) => {
      if (userId && person.id === userId) return false;
      const q = query.trim().toLowerCase()
      const matchesQuery =
        !q ||
        (person.full_name && person.full_name.toLowerCase().includes(q)) ||
        (person.username && person.username.toLowerCase().includes(q)) ||
        (person.bio && person.bio.toLowerCase().includes(q)) ||
        (person.city && person.city.toLowerCase().includes(q)) ||
        (person.category && person.category.toLowerCase().includes(q))

      if (mode === 'do' && doCategory !== 'all') {
        const catLower = (person.category || '').toLowerCase()
        const bioLower = (person.bio || '').toLowerCase()
        const target = doCategory.toLowerCase()
        const matchesCat =
          catLower.includes(target) ||
          bioLower.includes(target) ||
          (target === 'photography' && catLower.includes('creator')) ||
          (target === 'videography' && catLower.includes('creator'))
        return matchesQuery && matchesCat
      }

      const matchesCity =
        selectedCity === "All" ||
        (person.city || "").toLowerCase().includes(selectedCity.split(",")[0].toLowerCase())
      return matchesQuery && matchesCity
    })

    if (!selectedEvent) return matched

    const targetCat = selectedEvent.category.toLowerCase()
    return [...matched].sort((a, b) => {
      const aMatch =
        (a.category || "").toLowerCase().includes(targetCat) ||
        (a.bio || "").toLowerCase().includes(targetCat)
          ? 1
          : 0
      const bMatch =
        (b.category || "").toLowerCase().includes(targetCat) ||
        (b.bio || "").toLowerCase().includes(targetCat)
          ? 1
          : 0
      return bMatch - aMatch
    })
  }, [profiles, query, mode, doCategory, selectedEvent, selectedCity])

  const filteredGoEvents = useMemo(() => {
    return events.filter((evt) => {
      if (evt.mode !== 'go') return false
      const q = query.trim().toLowerCase()
      const matchesQuery =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q) ||
        evt.city.toLowerCase().includes(q)
      const matchesCat = goCategory === 'All' || evt.category === goCategory
      const matchesCity =
        selectedCity === "All" ||
        evt.city.toLowerCase().includes(selectedCity.split(",")[0].toLowerCase())
      return matchesQuery && matchesCat && matchesCity
    })
  }, [events, query, goCategory, selectedCity])

  const filteredDoEvents = useMemo(() => {
    return events.filter((evt) => {
      if (evt.mode !== 'do') return false
      const q = query.trim().toLowerCase()
      const matchesQuery =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q) ||
        evt.city.toLowerCase().includes(q)
      const activeDoLabel =
        DO_CATEGORIES.find((c) => c.id === doCategory)?.label.toLowerCase() || 'all'
      const matchesCat =
        doCategory === 'all' || evt.category.toLowerCase().includes(activeDoLabel)
      return matchesQuery && matchesCat
    })
  }, [events, query, doCategory])

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!requestTitle.trim() || !mode) return

    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(`${basePath}?mode=${mode}`)}`)
      return
    }

    setPosting(true)
    setPostError(null)

    const { data, error } = await supabase
      .from('dispatch_events')
      .insert({
        creator_id: userId,
        mode,
        title: requestTitle.trim(),
        category: requestCategory,
        event_date: requestDate.trim() || 'This Weekend',
        city: requestCity,
        looking_count: 1,
        max_spots: requestMaxSpots ? Math.max(1, Number(requestMaxSpots)) : null,
      })
      .select('id, creator_id, mode, title, category, event_date, city, looking_count')
      .single()

    if (error) {
      setPostError(error.message)
    } else if (data) {
      setEvents((prev) => [data as DispatchEvent, ...prev])
      setSelectedEvent(data as DispatchEvent)
      setRequestSent(true)
      setRequestTitle('')
      setRequestMaxSpots('')
    }

    setPosting(false)
  }

  function buildConnectHref(person: TalentProfile) {
    const params = new URLSearchParams({ creatorId: person.id })
    if (selectedEvent) {
      params.set('eventTitle', selectedEvent.title)
      params.set('eventDate', selectedEvent.event_date)
    }
    const targetBookingUrl = `/dashboard/book?${params.toString()}`
    return userId
      ? targetBookingUrl
      : `/login?next=${encodeURIComponent(targetBookingUrl)}`
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto max-w-4xl px-6 py-10 space-y-10">
        {/* Top City + Intent Fork / Mode Switcher */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-900 pb-4">
            <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
              {activeCard === null
                ? 'WHAT DO YOU NEED SOMEONE FOR?'
                : activeCard === 'go'
                ? 'GO SOMEWHERE'
                : activeCard === 'make'
                ? 'MAKE SOMETHING'
                : 'DO SOMETHING'}
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              ATLANTA, GA
            </span>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={requestTitle}
                onChange={(e) => setRequestTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && requestTitle.trim()) {
                    e.preventDefault();
                    const nextCard = detectIntentCard(requestTitle);
                    selectMode(nextCard === 'go' ? 'go' : 'do');
                    setActiveCard(nextCard);
                  }
                }}
                placeholder="Describe what you need someone to do... (e.g. kill a wasp nest, dance partner, move a couch)"
                className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextCard = detectIntentCard(requestTitle);
                  selectMode(nextCard === 'go' ? 'go' : 'do');
                  setActiveCard(nextCard);
                }}
                className="shrink-0 rounded-xl bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
              >
                Find Someone
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* GO SOMEWHERE CARD */}
            <button
              type="button"
              onClick={() => selectMode('go')}
              className={`text-left rounded-2xl border p-6 transition flex flex-col justify-between gap-6 cursor-pointer ${
                mode === 'go'
                  ? 'border-white bg-neutral-900'
                  : 'border-neutral-800 bg-neutral-950 hover:border-neutral-600'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-black tracking-tight uppercase">
                    GO SOMEWHERE
                  </span>
                  {mode === 'go' && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Find someone to attend an event or experience with you.
                </p>
              </div>
              <div>
                <span className="inline-block rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black">
                  EXPLORE
                </span>
              </div>
            </button>

            {/* DO SOMETHING CARD */}
            <button
              type="button"
              onClick={() => {
                selectMode('do')
                setActiveCard('do')
              }}
              className={`text-left rounded-2xl border p-6 transition flex flex-col justify-between gap-6 cursor-pointer ${
                activeCard === 'do'
                  ? 'border-white bg-neutral-900'
                  : 'border-neutral-800 bg-neutral-950 hover:border-neutral-600'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-black tracking-tight uppercase">
                    DO SOMETHING
                  </span>
                  {activeCard === 'do' && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Find someone to help, create, work or experience something with you.
                </p>
              </div>
              <div>
                <span className="inline-block rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black">
                  FIND SOMEONE
                </span>
              </div>
            </button>

            {/* MAKE SOMETHING CARD */}
            <button
              type="button"
              onClick={() => {
                selectMode('do')
                setActiveCard('make')
              }}
              className={`text-left rounded-2xl border p-6 transition flex flex-col justify-between gap-6 cursor-pointer ${
                activeCard === 'make'
                  ? 'border-white bg-neutral-900'
                  : 'border-neutral-800 bg-neutral-950 hover:border-neutral-600'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-black tracking-tight uppercase whitespace-nowrap">
                    MAKE SOMETHING
                  </span>
                  {activeCard === 'make' && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Find a creator, extra, photographer, or collaborator to build with you.
                </p>
              </div>
              <div>
                <span className="inline-block rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black">
                  CREATE
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* MODE 1: GO SOMEWHERE */}
        {mode === 'go' && (
          <div className="space-y-10">
            <section className="space-y-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight uppercase">GO SOMEWHERE</h1>
                <p className="text-sm text-neutral-400 mt-1">
                  Find something worth going to. Find someone to go with.
                </p>
              </div>

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events, places or experiences..."
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
              />

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                  EXPLORE BY CATEGORY
                </p>
                <div className="flex flex-wrap gap-2">
                  {['All', ...GO_CATEGORIES].map((cat) => {
                    const active = goCategory === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGoCategory(cat)}
                        className={`rounded-full px-4 py-2 text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-white text-black border-white'
                            : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            <hr className="border-neutral-900" />

            {/* HAPPENING NEAR YOU (GO SOMEWHERE) */}
            
          {/* METRO CITY & GPS BAR */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-400">
                City filter: <strong className="text-white">{selectedCity}</strong>
              </span>
              <div className="flex items-center gap-2">
                {gpsNotice && <span className="text-xs text-emerald-400">{gpsNotice}</span>}
                <button
                  type="button"
                  onClick={handleDetectGpsCity}
                  disabled={detectingLocation}
                  className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-semibold text-white hover:border-white transition cursor-pointer disabled:opacity-50"
                >
                  {detectingLocation ? "Locating..." : "Use my GPS"}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All", ...METRO_CITY_HUBS.map((h) => h.label)].map((cityLabel) => {
                const active = selectedCity === cityLabel
                return (
                  <button
                    key={cityLabel}
                    type="button"
                    onClick={() => {
                      setSelectedCity(cityLabel)
                      if (cityLabel !== "All") setRequestCity(cityLabel)
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? "bg-white text-black border-white"
                        : "bg-black text-neutral-300 border-neutral-800 hover:border-neutral-600"
                    }`}
                  >
                    {cityLabel.replace(", GA", "")}
                  </button>
                )
              })}
            </div>
          </div>

          {joinedEventIds.length > 0 && (
              <section className="rounded-2xl border border-emerald-900/60 bg-neutral-950 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-emerald-400">
                    Your I'm Down list ({joinedEventIds.length})
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {events
                    .filter((item) => joinedEventIds.includes(item.id))
                    .map((joinedEvt) => (
                      <div
                        key={joinedEvt.id}
                        className="rounded-xl border border-neutral-800 bg-black p-3.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{joinedEvt.title}</p>
                          <p className="text-xs text-neutral-400">
                            {joinedEvt.event_date || 'Date TBA'} · {joinedEvt.city}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleInterest(joinedEvt)}
                          className="shrink-0 rounded-lg border border-neutral-800 px-2.5 py-1 text-xs text-neutral-400 hover:border-rose-800 hover:text-rose-400 transition cursor-pointer"
                        >
                          Leave
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {!selectedEvent && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  HAPPENING NEAR YOU
                </h2>
                <span className="text-xs text-neutral-500">{filteredGoEvents.length} events</span>
              </div>

              {filteredGoEvents.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-white">No events match that filter yet</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Clear your search/category or post where you are going so others can join.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("")
                        setGoCategory("All")
                      }}
                      className="rounded-xl border border-neutral-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                    >
                      + Post Event
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredGoEvents.map((evt) => {
                  const isOwnPost = Boolean(userId && evt.creator_id === userId)
                  const isSelected = false
                  const isFull =
                    typeof evt.max_spots === "number" &&
                    evt.max_spots > 0 &&
                    (evt.approved_count ?? 0) >= evt.max_spots
                  const isJoined = joinedEventIds.includes(evt.id)
                  return (
                    <div
                      key={evt.id}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition ${
                        isSelected
                          ? 'border-white bg-neutral-900'
                          : isOwnPost
                          ? 'border-neutral-700 bg-neutral-950/90'
                          : 'border-neutral-800 bg-neutral-950'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="h-28 rounded-xl border border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-3 flex flex-col justify-between">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full border border-neutral-700 bg-black/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                              {evt.category}
                            </span>
                            {isOwnPost && (
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                                YOUR POST
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-neutral-400">
                            {evt.event_date || 'Date TBA'}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-white leading-snug">
                            {evt.title}
                          </h3>
                          <p className="text-xs text-neutral-400 mt-1">{evt.city}</p>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-neutral-900 pt-3">
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="text-emerald-400">
                            {isOwnPost
                              ? 'Hosted by you · Live in feed'
                              : evt.max_spots
                              ? `${evt.approved_count ?? 0} / ${evt.max_spots} spots filled`
                              : `${evt.looking_count} ${evt.looking_count === 1 ? 'person' : 'people'} looking to go`}
                          </span>
                          <Link
                            href={`/e/${evt.id}`}
                            className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition"
                          >
                            Flyer →
                          </Link>
                        </div>

                        {isOwnPost ? (
                          <div className="flex items-center gap-2">
                            <span className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-neutral-400 select-none">
                              Your Event
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteOwnEvent(evt.id)}
                              disabled={deletingId === evt.id}
                              className="rounded-xl border border-neutral-800 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 hover:border-rose-800 hover:text-rose-400 transition cursor-pointer disabled:opacity-50"
                            >
                              {deletingId === evt.id ? '...' : 'Remove'}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectEvent(evt)}
                              className="flex-1 rounded-xl bg-white py-2.5 px-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                            >
                              Find someone
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleInterest(evt)}
                              disabled={togglingEventId === evt.id || (!isJoined && isFull)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                isJoined
                                  ? "border-emerald-500 bg-emerald-950/70 text-emerald-300"
                                  : isFull
                                  ? "border-rose-900 bg-rose-950/60 text-rose-400"
                                  : "border-neutral-700 text-white hover:border-white"
                              }`}
                            >
                              {isJoined ? "✓ Down" : isFull ? "FULL" : "I'm Down"}
                            </button>
                            {evt.creator_id && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!userId) {
                                    router.push(`/login?next=${encodeURIComponent(`${basePath}?mode=${mode || 'go'}`)}`)
                                    return
                                  }
                                  setChatEvent(evt)
                                }}
                                className="rounded-xl border border-neutral-700 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:border-white transition cursor-pointer"
                              >
                                Message
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
              )}
            </section>
            )}

            {!selectedEvent && <hr className="border-neutral-900" />}

            {/* FIND COMPANION -> VIEW PROFILES -> CONNECT */}
            <section ref={peopleSectionRef} className="space-y-4 scroll-mt-24">
              {selectedEvent ? (
                <div className="rounded-2xl border border-white/20 bg-neutral-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                        FOCUSED EVENT
                      </span>
                      <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                        {selectedEvent.category}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {selectedEvent.event_date} · {selectedEvent.city}
                      </span>
                    </div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-white">
                      {selectedEvent.title}
                    </h2>
                    <p className="text-xs text-emerald-400 font-semibold">
                      Finding companions for this specific event
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="shrink-0 rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition cursor-pointer"
                  >
                    ← All Events
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                    PEOPLE LOOKING TO PULL UP
                  </h2>
                </div>
              )}

              {loading ? (
                <div className="h-24 rounded-xl border border-neutral-900 bg-neutral-950 animate-pulse" />
              ) : filteredProfiles.length === 0 ? (
                <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-xs text-neutral-400">
                  No members listed yet—post your event below so people in Atlanta can pull up with you.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredProfiles.map((person) => {
                    const isSelf = Boolean(userId && person.id === userId)
                    const displayName = person.full_name || person.username || 'PULL UP Member'
                    const initial = displayName.charAt(0).toUpperCase()
                    const connectHref = buildConnectHref(person)
                    const eventQuery = selectedEvent
                      ? `?eventTitle=${encodeURIComponent(selectedEvent.title)}&eventDate=${encodeURIComponent(selectedEvent.event_date)}`
                      : ""
                    const profileHref = person.username ? `/u/${person.username}${eventQuery}` : connectHref

                    return (
                      <div
                        key={person.id}
                        className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-neutral-700 transition"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {person.avatar_url ? (
                            <img
                              src={person.avatar_url}
                              alt={displayName}
                              className="h-12 w-12 rounded-full object-cover border border-neutral-800 shrink-0"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-sm font-bold text-white shrink-0">
                              {initial}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white truncate">
                                {displayName}
                              </span>
                              {person.username && (
                                <span className="text-xs text-neutral-500">
                                  @{person.username}
                                </span>
                              )}
                              {isSelf && (
                                <span className="rounded-full border border-neutral-700 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-300">
                                  YOU
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-neutral-300 mt-0.5 truncate">
                              {selectedEvent
                                ? `Available for ${selectedEvent.title} · ${person.city || 'Atlanta, GA'}`
                                : person.bio || `Down to explore ${person.city || 'Atlanta, GA'}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={isSelf ? '/dashboard/profile' : profileHref}
                            className="rounded-xl border border-neutral-700 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
                          >
                            {isSelf ? 'Edit Profile' : 'View Profile'}
                          </Link>
                          {!isSelf && (
                            <Link
                              href={connectHref}
                              className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                            >
                              Pull Up
                            </Link>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* HAVE AN EVENT IN MIND? */}
            <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                    HAVE AN EVENT IN MIND?
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Drop the event or spot and find someone ready to go with you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestForm((prev) => !prev)
                    setRequestSent(false)
                    setPostError(null)
                  }}
                  className="shrink-0 rounded-xl bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                >
                  Find someone to go with
                </button>
              </div>

              {showRequestForm && (
                <form onSubmit={handleQuickSubmit} className="space-y-3 pt-3 border-t border-neutral-900">
                  <input
                    type="text"
                    required
                    value={requestTitle}
                    onChange={(e) => setRequestTitle(e.target.value)}
                    placeholder="Event name (e.g. Live Show at Tabernacle)"
                    className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={requestCategory}
                      onChange={(e) => setRequestCategory(e.target.value)}
                      className="rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
                    >
                      {GO_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={requestDate}
                      onChange={(e) => setRequestDate(e.target.value)}
                      placeholder="When (e.g. Friday, Dec 18 · 9 PM)"
                      className="rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      value={requestMaxSpots}
                      onChange={(e) => setRequestMaxSpots(e.target.value)}
                      placeholder="Max spots (optional)"
                      className="rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                    />
                  </div>
                  {postError && <p className="text-xs text-rose-400">{postError}</p>}
                  <div className="flex items-center justify-between gap-4">
                    {requestSent ? (
                      <span className="text-xs text-emerald-400">
                        Live in Happening Near You! Select a companion above to connect.
                      </span>
                    ) : (
                      <span className="text-xs text-neutral-500">
                        {userId ? 'Posts live to Atlanta dispatch' : 'Log in required to post'}
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={posting}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black disabled:opacity-50"
                    >
                      {posting ? 'Posting...' : 'Post Event'}
                    </button>
                  </div>
                
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                      Metro City
                    </label>
                    <select
                      aria-label="Event city"
                      value={requestCity}
                      onChange={(e) => setRequestCity(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                    >
                      {METRO_CITY_HUBS.map((hub) => (
                        <option key={hub.label} value={hub.label}>
                          {hub.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

        {/* MODE 2: DO SOMETHING */}
        {mode === 'do' && (
          <div className="space-y-10">
            <section className="space-y-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight uppercase">{activeCard === 'make' ? 'MAKE SOMETHING' : 'DO SOMETHING'}</h1>
                <p className="text-sm text-neutral-400 mt-1">
                  {activeCard === 'make' ? 'What are you building or filming?' : 'What do you need someone to handle?'}
                </p>
              </div>

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for a person, skill or activity..."
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
              />

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                  {activeCard === 'make' ? 'COLLABORATE ON' : 'FIND SOMEONE FOR'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {DO_CATEGORIES.filter((cat) => {
                    if (cat.id === 'all') return true;
                    const makeLabels = ['Content Creation', 'Photography', 'Videography', 'Music', 'Collaboration', 'Business'];
                    return activeCard === 'make'
                      ? makeLabels.includes(cat.label)
                      : !['Content Creation', 'Photography', 'Videography', 'Music', 'Collaboration'].includes(cat.label);
                  }).map((cat) => {
                    const active = doCategory === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDoCategory(cat.id)}
                        className={`rounded-full px-4 py-2 text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-white text-black border-white'
                            : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                        }`}
                      >
                        {cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            <hr className="border-neutral-900" />

            {/* HAPPENING NEAR YOU (DO SOMETHING) */}
            {!selectedEvent && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  HAPPENING NEAR YOU
                </h2>
                <span className="text-xs text-neutral-500">{filteredDoEvents.length} active</span>
              </div>

              {filteredDoEvents.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-white">No active requests in this filter yet</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Clear your filter or post what you need done so local talent can pull up.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("")
                        setDoCategory("all")
                      }}
                      className="rounded-xl border border-neutral-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                    >
                      + Post Request
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredDoEvents.map((evt) => {
                  const isOwnPost = Boolean(userId && evt.creator_id === userId)
                  const isSelected = false
                  return (
                    <div
                      key={evt.id}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition ${
                        isSelected
                          ? 'border-white bg-neutral-900'
                          : isOwnPost
                          ? 'border-neutral-700 bg-neutral-950/90'
                          : 'border-neutral-800 bg-neutral-950'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="h-28 rounded-xl border border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-3 flex flex-col justify-between">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full border border-neutral-700 bg-black/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                              {evt.category}
                            </span>
                            {isOwnPost && (
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                                YOUR POST
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-neutral-400">
                            {evt.event_date}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-white leading-snug">
                            {evt.title}
                          </h3>
                          <p className="text-xs text-neutral-400 mt-1">{evt.city}</p>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-neutral-900 pt-3">
                        <p className="text-xs font-semibold text-emerald-400">
                          {isOwnPost
                            ? 'Posted by you · Live in feed'
                            : `${evt.looking_count} ${evt.looking_count === 1 ? 'person' : 'people'} collaborating`}
                        </p>

                        {isOwnPost ? (
                          <div className="flex items-center gap-2">
                            <span className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-neutral-400 select-none">
                              Your Request
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteOwnEvent(evt.id)}
                              disabled={deletingId === evt.id}
                              className="rounded-xl border border-neutral-800 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400 hover:border-rose-800 hover:text-rose-400 transition cursor-pointer disabled:opacity-50"
                            >
                              {deletingId === evt.id ? '...' : 'Remove'}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectEvent(evt)}
                              className="flex-1 rounded-xl bg-white py-2.5 px-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                            >
                              Find someone
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleInterest(evt)}
                              disabled={togglingEventId === evt.id}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 ${
                                joinedEventIds.includes(evt.id)
                                  ? "border-emerald-500 bg-emerald-950/70 text-emerald-300"
                                  : "border-neutral-700 text-white hover:border-white"
                              }`}
                            >
                              {joinedEventIds.includes(evt.id) ? "✓ Down" : "I'm Down"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
              )}
            </section>
            )}

            {!selectedEvent && <hr className="border-neutral-900" />}

            {/* PEOPLE AVAILABLE */}
            <section ref={peopleSectionRef} className="space-y-4 scroll-mt-24">
              {selectedEvent ? (
                <div className="rounded-2xl border border-white/20 bg-neutral-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black">
                        FOCUSED REQUEST
                      </span>
                      <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                        {selectedEvent.category}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {selectedEvent.event_date} · {selectedEvent.city}
                      </span>
                    </div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-white">
                      {selectedEvent.title}
                    </h2>
                    <p className="text-xs text-emerald-400 font-semibold">
                      Finding people to pull up for this specific item
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="shrink-0 rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition cursor-pointer"
                  >
                    ← All Active
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                    PEOPLE AVAILABLE
                  </h2>
                  <span className="text-xs text-neutral-500">
                    {filteredProfiles.length} available
                  </span>
                </div>
              )}

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-28 rounded-2xl border border-neutral-900 bg-neutral-950 animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredProfiles.length === 0 ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center space-y-3">
                  <p className="text-sm font-bold text-white">No one matched that filter yet</p>
                  <p className="text-xs text-neutral-400">
                    Clear your filter or post a request below so talent can pull up to you.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setDoCategory('all')
                      setSelectedEvent(null)
                    }}
                    className="rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black cursor-pointer"
                  >
                    Show All Available People
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredProfiles.map((person) => {
                    const isSelf = Boolean(userId && person.id === userId)
                    const displayName = person.full_name || person.username || 'PULL UP Talent'
                    const initial = displayName.charAt(0).toUpperCase()
                    const rate = Number(person.hourly_rate || 0)
                    const connectHref = buildConnectHref(person)
                    const profileHref = person.username ? `/u/${person.username}` : connectHref

                    return (
                      <div
                        key={person.id}
                        className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:border-neutral-700 transition"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          {person.avatar_url ? (
                            <img
                              src={person.avatar_url}
                              alt={displayName}
                              className="h-14 w-14 rounded-full object-cover border border-neutral-800 shrink-0"
                            />
                          ) : (
                            <div className="h-14 w-14 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-base font-extrabold text-white shrink-0">
                              {initial}
                            </div>
                          )}

                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-extrabold text-white">
                                {displayName}
                              </span>
                              {person.username && (
                                <span className="text-xs text-neutral-500">
                                  @{person.username}
                                </span>
                              )}
                              {isSelf && (
                                <span className="rounded-full border border-neutral-700 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-300">
                                  YOU
                                </span>
                              )}
                              {person.category && (
                                <span className="rounded-full border border-neutral-800 bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
                                  {person.category}
                                </span>
                              )}
                              {person.stripe_account_id && (
                                <span className="rounded-full border border-emerald-800 bg-emerald-950 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                                  VERIFIED
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-neutral-300 leading-relaxed">
                              {person.bio || 'Available for sessions, events, and on-demand pull ups.'}
                            </p>

                            <div className="flex items-center gap-3 text-xs text-neutral-400 pt-0.5">
                              <span>{person.city || 'Atlanta, GA'}</span>
                              <span>·</span>
                              <span className="font-bold text-white">
                                {rate > 0 ? `$${rate}/hr` : 'Open to Pull Up'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                          <Link
                            href={isSelf ? '/dashboard/profile' : profileHref}
                            className="w-full sm:w-auto text-center rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
                          >
                            {isSelf ? 'Edit Profile' : 'View Profile'}
                          </Link>
                          {!isSelf && (
                            <Link
                              href={connectHref}
                              className="w-full sm:w-auto text-center rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
                            >
                              Pull Up
                            </Link>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* CAN'T FIND WHAT YOU NEED? */}
            <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                    CAN'T FIND WHAT YOU NEED?
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Describe what you need. We'll help you find someone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestForm((prev) => !prev)
                    setRequestSent(false)
                    setPostError(null)
                  }}
                  className="shrink-0 rounded-xl bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
                >
                  POST A REQUEST
                </button>
              </div>

              {showRequestForm && (
                <form onSubmit={handleQuickSubmit} className="space-y-3 pt-3 border-t border-neutral-900">
                  <input
                    type="text"
                    required
                    value={requestTitle}
                    onChange={(e) => setRequestTitle(e.target.value)}
                    placeholder="What do you need? (e.g. Need a videographer for 2 hours in Midtown)"
                    className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={requestCategory}
                      onChange={(e) => setRequestCategory(e.target.value)}
                      className="rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
                    >
                      {DO_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                        <option key={cat.id} value={cat.label}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={requestDate}
                      onChange={(e) => setRequestDate(e.target.value)}
                      placeholder="When (e.g. Today · 5:00 PM)"
                      className="rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white placeholder-neutral-500 focus:border-white focus:outline-none"
                    />
                  </div>
                  {postError && <p className="text-xs text-rose-400">{postError}</p>}
                  <div className="flex items-center justify-between gap-4">
                    {requestSent ? (
                      <span className="text-xs text-emerald-400">
                        Request posted live to Happening Near You!
                      </span>
                    ) : (
                      <span className="text-xs text-neutral-500">
                        {userId ? 'Direct dispatch to local talent' : 'Log in required to post'}
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={posting}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black disabled:opacity-50"
                    >
                      {posting ? 'Posting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </main>
        {chatEvent && userId && chatEvent.creator_id && chatEvent.creator_id !== userId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-lg rounded-3xl border border-neutral-800 bg-neutral-950 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                    Host Coordination
                  </p>
                  <h3 className="text-base font-black text-white">{chatEvent.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setChatEvent(null)}
                  className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-bold uppercase text-white hover:border-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <PullUpChatThread
                currentUserId={userId}
                otherUserId={chatEvent.creator_id}
                otherUserName="Event Host"
                eventId={chatEvent.id}
                contextLabel={`${chatEvent.title} · ${chatEvent.city}`}
              />
            </div>
          </div>
        )}
      </div>
  )
}

export default function ExploreBoard({ basePath = '/' }: { basePath?: string }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white px-6 py-10">
          <div className="mx-auto max-w-4xl h-48 rounded-2xl border border-neutral-900 bg-neutral-950 animate-pulse" />
        </div>
      }
    >
      <ExploreBoardContent basePath={basePath} />
    </Suspense>
  )
}
