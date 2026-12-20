import Link from 'next/link'

export default function SafetyPage() {
  return (
    <main className="min-h-screen bg-black text-white px-6 py-12">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <Link
            href="/"
            className="text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition"
          >
            ← Back to Pull Up
          </Link>
          <h1 className="mt-4 text-3xl font-black tracking-tight uppercase">
            Safety &amp; Protection
          </h1>
          <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
            Pull Up connects real people for real-world requests. These rules keep both sides protected.
          </p>
        </div>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            1. Keep It Inside Pull Up
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Keep conversations, scope agreements, and meeting details inside Pull Up messages. Off-platform deals and cash side-agreements are not covered by payment protection or dispute support.
          </p>
        </section>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            2. Arrival Verification
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            When you meet up, both sides confirm arrival inside the booking screen. That creates a timestamped record before the request begins.
          </p>
        </section>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            3. Payment Protection &amp; Disputes
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Funds are authorized upfront through Stripe and held until completion. If something goes wrong or a no-show happens, flag the booking inside the app before funds are released so our team can review the chat and arrival timestamps.
          </p>
        </section>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            4. What&apos;s Not Allowed
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Requests involving illegal activity, weapons, harassment or confrontation, unlicensed hazardous work, sexual services, or anything that puts someone at physical risk are not permitted and may result in immediate removal.
          </p>
        </section>
      </div>
    </main>
  )
}
