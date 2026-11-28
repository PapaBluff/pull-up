'use client'

import { useState } from 'react'
import InfoShell from '@/components/InfoShell'

export default function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !message.trim()) return
    setSent(true)
  }

  return (
    <InfoShell title="Contact Us" subtitle="Need help with a booking or payout? Reach out anytime.">
      {sent ? (
        <div className="rounded-2xl border border-emerald-800 bg-emerald-950/60 p-6 space-y-2">
          <div className="text-sm font-bold text-emerald-300">Message received</div>
          <p className="text-xs text-neutral-300">
            Thanks {name || 'there'}—we received your note and will reply to {email} shortly.
            For urgent booking issues, you can also email support@papabluff.com directly.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-4"
        >
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Jordan"
              className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              How can we help?
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include your booking ID if your question is about an active appearance..."
              className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-white py-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-neutral-200 transition"
          >
            Send Message
          </button>
        </form>
      )}
    </InfoShell>
  )
}