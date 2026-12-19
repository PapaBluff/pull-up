'use client'

import { useState } from 'react'

export default function ShareEventActions({
  eventId,
  title,
  city,
}: {
  eventId: string
  title: string
  city: string
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/e/${eventId}` : `/e/${eventId}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  async function handleNativeShare() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/e/${eventId}` : `/e/${eventId}`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${title} · PULL UP`,
          text: `Pull up to ${title} in ${city}`,
          url,
        })
        return
      } catch {
        // fall back to copy
      }
    }
    await handleCopy()
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleNativeShare}
        className="rounded-xl bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition cursor-pointer"
      >
        Share Flyer Link
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className="rounded-xl border border-neutral-700 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition cursor-pointer"
      >
        {copied ? '✓ Link Copied' : 'Copy Link'}
      </button>
    </div>
  )
}
