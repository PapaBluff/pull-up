import InfoShell from '@/components/InfoShell'

export default function TermsPage() {
  return (
    <InfoShell title="Terms of Use" subtitle="Last updated: November 2026">
      <p>
        Welcome to Papa Bluff (www.papabluff.com). By creating an account, listing services,
        or booking an appearance through PULL UP, you agree to these Terms of Use.
      </p>
      <h2 className="text-base font-bold text-white pt-2">1. Marketplace Role</h2>
      <p>
        Papa Bluff provides the software and payment coordination platform connecting bookers
        with independent creators and talent. Creators are independent contractors, not
        employees of Papa Bluff.
      </p>
      <h2 className="text-base font-bold text-white pt-2">2. Payments & Escrow Release</h2>
      <p>
        All booking payments are processed through Stripe. Funds are held until the
        scheduled appearance is marked completed, at which point creator payouts are
        transferred to the creator's connected Stripe account.
      </p>
      <h2 className="text-base font-bold text-white pt-2">3. Conduct & Safety</h2>
      <p>
        Users must provide accurate booking locations, respect agreed times, and comply with
        all local laws. Harassment, fraud, or off-platform payment circumvention may result
        in account suspension.
      </p>
    </InfoShell>
  )
}