'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function BookingReviewCard({
  bookingId,
  reviewerId,
  revieweeId,
  revieweeName,
}: {
  bookingId: string
  reviewerId: string
  revieweeId: string
  revieweeName: string
}) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [existingReview, setExistingReview] = useState<{
    rating: number
    comment: string | null
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadExisting() {
      const supabase = createClient()
      const { data } = await supabase
        .from('reviews')
        .select('rating, comment')
        .eq('booking_id', bookingId)
        .eq('reviewer_id', reviewerId)
        .maybeSingle()

      if (data) setExistingReview(data)
      setLoading(false)
    }

    loadExisting()
  }, [bookingId, reviewerId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const supabase = createClient()
    const { error: insertError } = await supabase.from('reviews').insert({
      booking_id: bookingId,
      reviewer_id: reviewerId,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim() || null,
    })

    if (insertError) {
      setError(insertError.message)
    } else {
      setExistingReview({ rating, comment: comment.trim() || null })
    }

    setSubmitting(false)
  }

  if (loading) return null

  if (existingReview) {
    return (
      <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
          YOUR REVIEW SUBMITTED
        </div>
        <div className="text-lg font-bold text-white">
          {'★'.repeat(existingReview.rating)}
          <span className="text-neutral-700">{'★'.repeat(5 - existingReview.rating)}</span>
        </div>
        {existingReview.comment && (
          <p className="text-sm text-neutral-300">{existingReview.comment}</p>
        )}
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-4"
    >
      <div>
        <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
          POST-INTERACTION REVIEW
        </div>
        <h2 className="text-lg font-bold text-white mt-1">
          Rate your experience with {revieweeName}
        </h2>
      </div>

      {/* Star Picker */}
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            className={`h-10 w-10 rounded-xl border text-lg font-bold transition ${
              star <= rating
                ? 'border-white bg-white text-black'
                : 'border-neutral-800 bg-black text-neutral-500 hover:text-white'
            }`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={`How did the appearance with ${revieweeName} go?`}
        className="w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
      />

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-white py-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-neutral-200 disabled:opacity-50 transition"
      >
        {submitting ? 'POSTING REVIEW...' : 'SUBMIT REVIEW'}
      </button>
    </form>
  )
}