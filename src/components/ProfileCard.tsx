'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export interface SharedProfileData {
  id: string
  full_name: string | null
  username: string | null
  bio: string | null
  city: string | null
  category: string | null
  phone_number?: string | null
  hourly_rate: number | null
  avatar_url: string | null
  stripe_account_id?: string | null
  is_available?: boolean | null
}

interface ProfileCardProps {
  profile: SharedProfileData
  email?: string | null
  editable?: boolean
  showPrivateDetails?: boolean
  onProfileUpdated?: (updated: SharedProfileData) => void
  footerActions?: React.ReactNode
}

export default function ProfileCard({
  profile,
  email = null,
  editable = false,
  showPrivateDetails = false,
  onProfileUpdated,
  footerActions,
}: ProfileCardProps) {
  const [editing, setEditing] = useState(false)
  const [fullName, setFullName] = useState(profile.full_name || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [city, setCity] = useState(profile.city || '')
  const [category, setCategory] = useState(profile.category || 'creators')
  const [phoneNumber, setPhoneNumber] = useState(profile.phone_number || '')
  const [hourlyRate, setHourlyRate] = useState(
    profile.hourly_rate != null ? String(profile.hourly_rate) : '0'
  )
  const [isAvailable, setIsAvailable] = useState(
    profile.is_available ?? Number(profile.hourly_rate ?? 0) > 0
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const displayName =
    profile.full_name || profile.username || email?.split('@')[0] || 'PULL UP Member'
  const cleanHandle = profile.username ? profile.username.replace(/^@/, '') : null
  const rateNum = Number(profile.hourly_rate ?? 0)
  const availableStatus = profile.is_available ?? rateNum > 0

  function openEditor() {
    setFullName(profile.full_name || '')
    setBio(profile.bio || '')
    setCity(profile.city || '')
    setCategory(profile.category || 'creators')
    setPhoneNumber(profile.phone_number || '')
    setHourlyRate(profile.hourly_rate != null ? String(profile.hourly_rate) : '0')
    setIsAvailable(profile.is_available ?? Number(profile.hourly_rate ?? 0) > 0)
    setError(null)
    setSavedNotice(null)
    setEditing(true)
  }

  async function handleQuickSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSavedNotice(null)

    const supabase = createClient()
    const cleanRate = Math.max(0, Number(hourlyRate) || 0)

    const payload: Record<string, unknown> = {
      full_name: fullName.trim() || null,
      bio: bio.trim() || null,
      city: city.trim() || null,
      category: category || null,
      phone_number: phoneNumber.trim() || null,
      hourly_rate: cleanRate,
      is_available: isAvailable,
    }

    const { data, error: updateError } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', profile.id)
      .select()
      .maybeSingle()

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    const nextProfile: SharedProfileData = {
      ...profile,
      ...(data as Partial<SharedProfileData> | null),
      full_name: fullName.trim() || null,
      bio: bio.trim() || null,
      city: city.trim() || null,
      category: category || null,
      phone_number: phoneNumber.trim() || null,
      hourly_rate: cleanRate,
      is_available: isAvailable,
    }

    onProfileUpdated?.(nextProfile)
    setSavedNotice('Profile saved.')
    setSaving(false)
    setEditing(false)
  }

  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-14 w-14 rounded-2xl object-cover border border-neutral-800 shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-xl font-black text-white shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-white truncate">{displayName}</h2>
            <p className="text-xs text-neutral-400 truncate">
              {cleanHandle ? `@${cleanHandle}` : 'No @handle set yet'}
            </p>
            {showPrivateDetails && email && (
              <p className="text-xs text-neutral-500 truncate mt-0.5">{email}</p>
            )}
          </div>
        </div>

        {editable && !editing && (
          <button
            type="button"
            onClick={openEditor}
            className="shrink-0 rounded-lg border border-neutral-700 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:border-white transition"
          >
            Quick Edit
          </button>
        )}
      </div>

      {savedNotice && (
        <p className="rounded-xl border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-xs text-emerald-300">
          {savedNotice}
        </p>
      )}

      {editing && editable ? (
        <form onSubmit={handleQuickSave} className="space-y-4 border-t border-neutral-900 pt-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Display Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What you do, gear/skills, or events you pull up to..."
              className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Atlanta, GA"
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="creators">Creators & Photography</option>
                <option value="home-help">Home Help</option>
                <option value="social">Social</option>
                <option value="learning">Learning</option>
                <option value="experiences">Experiences</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Contact Phone
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Hourly Rate (USD)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-neutral-800 bg-black px-3.5 py-3 text-xs">
            <span className="font-bold uppercase tracking-wider text-neutral-200">
              Available for Dispatch
            </span>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 accent-white"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-rose-900 bg-rose-950/50 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-neutral-200 transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-neutral-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm text-neutral-300 leading-relaxed">
            {profile.bio ||
              'Add a bio, city, and hourly rate so hosts and talent know what you pull up for.'}
          </p>

          <dl className="grid grid-cols-2 gap-3 border-t border-neutral-900 pt-4 text-xs">
            <div>
              <dt className="font-bold uppercase tracking-wider text-neutral-500">City</dt>
              <dd className="mt-1 font-semibold text-white">{profile.city || 'Not set'}</dd>
            </div>
            <div>
              <dt className="font-bold uppercase tracking-wider text-neutral-500">Category</dt>
              <dd className="mt-1 font-semibold capitalize text-white">
                {profile.category?.replace('-', ' ') || 'Not set'}
              </dd>
            </div>
            {showPrivateDetails && (
              <div>
                <dt className="font-bold uppercase tracking-wider text-neutral-500">Contact</dt>
                <dd className="mt-1 font-semibold text-white">
                  {profile.phone_number || 'Not set'}
                </dd>
              </div>
            )}
            <div>
              <dt className="font-bold uppercase tracking-wider text-neutral-500">Hourly Rate</dt>
              <dd className="mt-1 font-semibold text-white">
                {rateNum > 0 ? `$${rateNum}/hr` : 'Not listed ($0)'}
              </dd>
            </div>
          </dl>

          <div className="border-t border-neutral-900 pt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-neutral-500">
                Availability
              </span>
              <span
                className={`font-bold uppercase tracking-wider ${
                  availableStatus ? 'text-emerald-400' : 'text-neutral-400'
                }`}
              >
                {availableStatus ? 'Available' : 'Unavailable'}
              </span>
            </div>
            {showPrivateDetails && (
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-neutral-500">
                  Stripe Payouts
                </span>
                <span
                  className={`font-bold uppercase tracking-wider ${
                    profile.stripe_account_id ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {profile.stripe_account_id ? 'Connected' : 'Not Connected'}
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {footerActions && <div className="pt-1">{footerActions}</div>}
    </section>
  )
}
