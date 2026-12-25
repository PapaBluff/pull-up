'use client'
import PhotoLightbox from '@/components/PhotoLightbox'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function ProfileSettingsPage() {
  const supabase = useMemo(() => createClient(), [])

  const [userId, setUserId] = useState<string | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [city, setCity] = useState('')
  const [category, setCategory] = useState('')
  const [capabilityInput, setCapabilityInput] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [hourlyRate, setHourlyRate] = useState('0')
  const [stripeAccountId, setStripeAccountId] = useState<string | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        setLoading(false)
        return
      }

      setUserId(user.id)

      const { data } = await supabase
        .from('profiles')
        .select('full_name, username, bio, city, category, phone_number, hourly_rate, stripe_account_id, avatar_url, photos')
        .eq('id', user.id)
        .maybeSingle()

      if (!active) return

      if (data) {
        setFullName(data.full_name || '')
        setUsername(data.username || '')
        setBio(data.bio || '')
        setCity(data.city || '')
        setCategory(data.category || '')
        setPhoneNumber(data.phone_number || '')
        setHourlyRate(data.hourly_rate != null ? String(data.hourly_rate) : '0')
        setStripeAccountId(data.stripe_account_id || null)
        setAvatarUrl(data.avatar_url || null)
        setPhotos(Array.isArray(data.photos) ? data.photos : [])
      }

      setLoading(false)
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [supabase])

  const capabilities = category
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  function addCapability(raw: string) {
    const cleaned = raw.trim().replace(/^,+|,+$/g, '')
    if (!cleaned) return
    const exists = capabilities.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    )
    if (!exists) {
      setCategory([...capabilities, cleaned].join(', '))
    }
    setCapabilityInput('')
  }

  function removeCapability(target: string) {
    setCategory(capabilities.filter((item) => item !== target).join(', '))
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !userId) return
    setUploadingAvatar(true)
    setError(null)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const filePath = `avatars/${userId}-${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('profile-media')
        .upload(filePath, file, { upsert: true })
      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage
        .from('profile-media')
        .getPublicUrl(filePath)

      const publicUrl = urlData.publicUrl
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)
      if (updateError) throw updateError

      setAvatarUrl(publicUrl)
      setMessage('Profile photo updated!')
    } catch {
      setError('Could not upload photo. Please try a JPG or PNG under 5MB.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return

    if (!avatarUrl) {
      setError("Please upload a profile photo before saving.");
      return;
    }
    if (!fullName.trim() || !username.trim() || !city.trim() || !bio.trim() || capabilities.length === 0) {
      setError("Please complete your name, handle, city, bio, and add at least one service/capability.");
      return;
    }
    setSaving(true)
    setMessage(null)
    setError(null)

    const cleanUsername = username.trim().replace(/^@/, '').toLowerCase()
    const rateNumber = Math.max(0, Number(hourlyRate) || 0)

    const { error: upsertError } = await supabase.from('profiles').upsert({
      id: userId,
      full_name: fullName.trim() || null,
      username: cleanUsername || null,
      bio: bio.trim() || null,
      city: city.trim() || null,
      category: category || null,
      phone_number: phoneNumber.trim() || null,
      hourly_rate: rateNumber,
    })

    if (upsertError) {
      console.error("Profile save error:", upsertError)
      setError("We couldn't save your profile right now. Please try again.")
    } else {
      setUsername(cleanUsername)
      setMessage(
        rateNumber > 0
          ? 'Profile saved. You are now listed and bookable on PULL UP.'
          : 'Profile saved. Set an hourly rate above $0 whenever you want to take bookings.'
      )
    }

    setSaving(false)
  }

  async function handleConnectStripe() {
    setConnecting(true)
    setError(null)

    try {
      const res = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnPath: '/dashboard/profile' }),
      })

      const data = await res.json()
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Could not start Stripe Connect onboarding.')
      }

      window.location.href = data.url
    } catch (err: any) {
      setError(err.message)
      setConnecting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
        LOADING Profile...
      </div>
    )
  }

  if (!userId) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-6 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Log in to manage your profile</h1>
        <Link
          href="/login"
          className="rounded-xl bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-black"
        >
          LOG IN
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center">
      <main className="w-full max-w-xl px-6 py-10 space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Your PULL UP Profile</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Use one profile to book talent anytime—and set an hourly rate whenever you want to accept gigs yourself.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/dashboard"
              className="rounded-lg border border-neutral-800 px-3 py-2 text-xs font-semibold text-neutral-300 hover:border-white hover:text-white transition"
            >
              Bookings
            </Link>
            {username && (
              <Link
                href={`/u/${username}`}
                className="rounded-lg border border-neutral-700 px-3 py-2 text-xs font-semibold text-white hover:border-white transition"
              >
                ← Back to storefront
              </Link>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Display Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your display name"
                className="mt-2 w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="yourhandle"
                className="mt-2 w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Atlanta, GA"
                className="mt-2 w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                What I Pull Up For
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={capabilityInput}
                  onChange={(e) => setCapabilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      addCapability(capabilityInput)
                    }
                  }}
                  placeholder="e.g. Private chef, Dance partner, Kill wasps"
                  className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addCapability(capabilityInput)}
                  className="shrink-0 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition"
                >
                  Add
                </button>
              </div>
              {capabilities.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1 text-xs font-medium text-white"
                    >
                      {cap}
                      <button
                        type="button"
                        onClick={() => removeCapability(cap)}
                        className="text-neutral-400 hover:text-white transition"
                        aria-label={`Remove ${cap}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-1.5 text-[11px] text-neutral-500">
                Press Enter or comma to add anything you are willing to help with.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What you do, gear/skills, or what events you pull up to..."
              className="mt-2 w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Phone Number (For Dispatch Updates)
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="mt-2 w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Hourly Rate (USD) — Set Above $0 to Accept Bookings
              </label>
              <div className="mt-2 flex items-center rounded-xl border border-neutral-800 bg-black px-4 py-3">
                <span className="text-neutral-400 mr-2">$</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full bg-transparent text-sm font-bold text-white focus:outline-none"
                />
                <span className="text-xs text-neutral-500 ml-2">/ HR</span>
              </div>
            </div>

            <div className="border-t border-neutral-900 pt-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white">
                  Stripe Payouts
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {stripeAccountId
                    ? `Connected (${stripeAccountId.slice(0, 10)}...)`
                    : 'Connect Stripe to receive escrow payouts'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleConnectStripe}
                disabled={connecting}
                className="shrink-0 rounded-xl border border-neutral-700 bg-black px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition disabled:opacity-50"
              >
                {connecting ? 'OPENING...' : stripeAccountId ? 'MANAGE' : 'CONNECT'}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-900 bg-rose-950/50 p-3 text-xs text-rose-400">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-xl border border-emerald-900 bg-emerald-950/50 p-3 text-xs text-emerald-300">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-white py-4 text-xs font-extrabold uppercase tracking-wider text-black hover:bg-neutral-200 transition disabled:opacity-50"
          >
            {saving ? 'SAVING...' : 'SAVE Profile'}
          </button>
        </form>

      {photos.length > 0 && (
        <section className="space-y-3 pt-6 border-t border-neutral-900">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-neutral-400">
              Uploaded Gallery ({photos.length})
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {photos.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group relative overflow-hidden rounded-xl border border-neutral-800 cursor-pointer text-left"
              >
                <img
                  src={src}
                  alt={`Gallery photo ${idx + 1}`}
                  className="h-40 w-full object-cover transition group-hover:scale-[1.02]"
                />
              </button>
            ))}
          </div>
        </section>
      )}

      </main>
      <PhotoLightbox
    photos={photos}
    activeIndex={lightboxIndex}
    altPrefix="Gallery photo"
    onClose={() => setLightboxIndex(null)}
    onChangeIndex={setLightboxIndex}
  />
      </div>
  )
}

