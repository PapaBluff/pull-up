import InfoShell from '@/components/InfoShell'

export default function AdvertisePage() {
  return (
    <InfoShell
      title="Advertise"
      subtitle="Feature your venue, brand activation, or talent roster on Papa Bluff."
    >
      <p>
        Partner with Papa Bluff to promote local venues, featured creator drops, and
        sponsored city activations to active bookers and talent.
      </p>
      <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          PARTNERSHIPS & SPONSORSHIPS
        </div>
        <div className="text-base font-bold text-white">ads@papabluff.com</div>
      </div>
    </InfoShell>
  )
}