import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ShareEventActions from '@/components/ShareEventActions'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: evt } = await supabase
    .from('dispatch_events')
    .select('title, category, event_date, city, max_spots')
    .eq('id', id)
    .single()

  if (!evt) {
    return { title: 'Event Not Found · PULL UP' }
  }

  const description = `${evt.category} · ${evt.event_date || 'Date TBA'} · ${evt.city}${
    evt.max_spots ? ` · Cap: ${evt.max_spots} spots` : ''
  }`

  return {
    title: `${evt.title} · PULL UP`,
    description,
    openGraph: {
      title: `${evt.title} — Pull Up in ${evt.city}`,
      description,
      type: 'website',
    },
  }
}

export default async function EventFlyerPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: evt }, { count: approvedCount }] = await Promise.all([
    supabase
      .from('dispatch_events')
      .select('id, creator_id, mode, title, category, event_date, city, looking_count, max_spots')
      .eq('id', id)
      .single(),
    supabase
      .from('event_rsvps')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', id)
      .eq('status', 'approved'),
  ])

  if (!evt) {
    notFound()
  }

  let hostName = 'Local Host'
  if (evt.creator_id) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('full_name, username')
      .eq('id', evt.creator_id)
      .single()
    hostName = prof?.full_name || (prof?.username ? `@${prof.username}` : 'Local Host')
  }

  const filled = approvedCount ?? 0
  const isFull = typeof evt.max_spots === 'number' && evt.max_spots > 0 && filled >= evt.max_spots

  return (
    <main className="min-h-screen bg-black px-6 py-12 text-white flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl border border-neutral-800 bg-neutral-950 p-8 sm:p-10 space-y-8">
        <div className="flex items-center justify-between gap-4 border-b border-neutral-900 pb-5">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-widest text-black">
              PULL UP FLYER
            </span>
            <span className="rounded-full border border-neutral-700 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-300">
              {evt.category}
            </span>
          </div>
          <Link
            href="/"
            className="text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-white transition"
          >
            Explore Board →
          </Link>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            {evt.city} · {evt.event_date || 'Date TBA'}
          </p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            {evt.title}
          </h1>
          <p className="text-sm text-neutral-400">
            Hosted by <strong className="text-white">{hostName}</strong> · {evt.looking_count}{' '}
            {evt.looking_count === 1 ? 'person' : 'people'} looking to go
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-neutral-800 bg-black p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Spot Availability
            </p>
            <p className="text-lg font-black text-white mt-1">
              {evt.max_spots
                ? isFull
                  ? `FULL (${filled}/${evt.max_spots})`
                  : `${filled} / ${evt.max_spots} spots approved`
                : `${filled} approved (open cap)`}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              How To Join
            </p>
            <p className="text-sm text-neutral-300 mt-1">
              {isFull
                ? 'Capacity reached — check Explore for nearby pull ups.'
                : "Tap I'm Down on Explore or message the host to request a spot."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <ShareEventActions eventId={evt.id} title={evt.title} city={evt.city} />
          <Link
            href={`/?mode=${evt.mode || 'go'}`}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:border-neutral-600 transition"
          >
            {isFull ? 'Browse Other Events' : "RSVP on Explore"}
          </Link>
        </div>
      </div>
    </main>
  )
}
