'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface ReviewItem {
  id: string
  rating: number
  comment: string | null
  created_at: string
}

export default function CreatorReviewsSection({ creatorId }: { creatorId: string }) {
  const supabase = createClient()
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!creatorId) return

    async function loadReviews() {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, rating, comment, created_at')
        .eq('creator_id', creatorId)
        .order('created_at', { ascending: false })
        .limit(10)

      if (!error && data) {
        setReviews(data as ReviewItem[])
      }
      setLoading(false)
    }

    loadReviews()
  }, [supabase, creatorId])

  if (loading) {
    return <p className="text-xs text-neutral-500">Loading reviews...</p>
  }

  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
        <p className="text-sm text-neutral-400">
          No verified reviews yet. Reviews appear automatically after completed bookings.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {reviews.map((review) => {
        const stars = '★'.repeat(Math.min(5, Math.max(1, Math.round(review.rating || 5))))
        return (
          <div
            key={review.id}
            className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-amber-400">{stars}</span>
              <span className="text-[11px] text-neutral-500">
                {new Date(review.created_at).toLocaleDateString()}
              </span>
            </div>
            {review.comment && (
              <p className="text-sm text-neutral-200 leading-relaxed">
                “{review.comment}”
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}