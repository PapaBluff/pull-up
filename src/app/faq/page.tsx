import InfoShell from '@/components/InfoShell'

const FAQS = [
  {
    q: 'How does payment protection work?',
    a: 'When you book a creator, your payment is held securely in escrow. Funds are only released to the creator once the appearance is marked completed.',
  },
  {
    q: 'How do creators get paid?',
    a: 'Creators connect their bank account once under Set Up Creator Payouts in their dashboard. As soon as a booking is completed, their payout is transferred automatically.',
  },
  {
    q: 'What happens if a booking is cancelled?',
    a: 'Either side can cancel before completion from the booking details page. Uncompleted bookings do not release payouts.',
  },
  {
    q: 'Can I leave a review after an appearance?',
    a: 'Yes. Once a booking is marked completed, both the booker and creator can leave a 1–5 star rating and written review.',
  },
]

export default function FaqPage() {
  return (
    <InfoShell title="FAQ" subtitle="Common questions about booking, payouts, and reviews.">
      <div className="space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-2"
          >
            <h2 className="text-base font-bold text-white">{item.q}</h2>
            <p className="text-sm text-neutral-400">{item.a}</p>
          </div>
        ))}
      </div>
    </InfoShell>
  )
}