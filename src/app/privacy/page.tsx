import InfoShell from '@/components/InfoShell'

export default function PrivacyPage() {
  return (
    <InfoShell title="Privacy Policy" subtitle="Last updated: November 2026">
      <p>
        Papa Bluff respects your privacy. This policy explains what information we collect
        and how we use it to operate PULL UP.
      </p>
      <h2 className="text-base font-bold text-white pt-2">1. Information We Collect</h2>
      <p>
        We collect account details (name, username, email address, profile photo), booking
        details (location, date, duration, notes), and review submissions. Payment card and
        bank payout details are handled directly by Stripe and are never stored on our
        servers.
      </p>
      <h2 className="text-base font-bold text-white pt-2">2. How We Use Information</h2>
      <p>
        We use your data strictly to authenticate your account, coordinate active bookings
        between bookers and creators, process payouts, and display public creator profiles
        and verified reviews.
      </p>
      <h2 className="text-base font-bold text-white pt-2">3. Your Choices & Deletion</h2>
      <p>
        You may update your profile details anytime in your dashboard or request account
        deletion by contacting support@papabluff.com.
      </p>
    </InfoShell>
  )
}