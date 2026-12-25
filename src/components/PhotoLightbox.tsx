'use client'

import { useEffect } from 'react'

interface PhotoLightboxProps {
  photos: string[]
  activeIndex: number | null
  altPrefix?: string
  onClose: () => void
  onChangeIndex: (index: number) => void
}

export default function PhotoLightbox({
  photos,
  activeIndex,
  altPrefix = 'Gallery photo',
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  const isOpen = activeIndex !== null && photos.length > 0

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowRight') {
        onChangeIndex(((activeIndex ?? 0) + 1) % photos.length)
      } else if (event.key === 'ArrowLeft') {
        onChangeIndex(((activeIndex ?? 0) - 1 + photos.length) % photos.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, activeIndex, photos.length, onClose, onChangeIndex])

  if (!isOpen) return null

  const currentIndex = activeIndex ?? 0
  const currentSrc = photos[currentIndex]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen photo viewer"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-5xl flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between text-xs font-semibold text-neutral-300">
          <span>
            {currentIndex + 1} / {photos.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-white hover:border-white transition cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="relative flex w-full items-center justify-center">
          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() =>
                onChangeIndex((currentIndex - 1 + photos.length) % photos.length)
              }
              className="absolute left-2 z-10 rounded-full border border-neutral-700 bg-black/80 px-3.5 py-2 text-sm font-bold text-white hover:border-white transition cursor-pointer"
            >
              Prev
            </button>
          )}

          <img
            src={currentSrc}
            alt={`${altPrefix} ${currentIndex + 1}`}
            className="max-h-[80vh] w-auto max-w-full rounded-2xl border border-neutral-800 object-contain"
          />

          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => onChangeIndex((currentIndex + 1) % photos.length)}
              className="absolute right-2 z-10 rounded-full border border-neutral-700 bg-black/80 px-3.5 py-2 text-sm font-bold text-white hover:border-white transition cursor-pointer"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
