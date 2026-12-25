'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const MIN_PHOTOS = 5

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()

  const [role] = useState<'host' | 'creator'>('host')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [photoFiles, setPhotoFiles] = useState<File[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([])

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)

  // Password rule checks
  const hasMinLength = password.length >= 8
  const hasUppercase = /[A-Z]/.test(password)
  const hasLowercase = /[a-z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSpecial = /[^A-Za-z0-9]/.test(password)
  const isPasswordValid =
    hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial

  function sanitizeHandle(raw: string) {
    return raw
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_]/g, '')
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  function handlePhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    setPhotoFiles((prev) => [...prev, ...files])
    setPhotoPreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ])
  }

  function removePhoto(index: number) {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index))
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  async function uploadToProfileMedia(file: File, folder: string, userId: string) {
    const ext = file.name.split('.').pop() || 'jpg'
    const filePath = `${folder}/${userId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('profile-media')
      .upload(filePath, file, { upsert: true })

    if (uploadError) throw uploadError

    const { data: urlData } = supabase.storage
      .from('profile-media')
      .getPublicUrl(filePath)

    return urlData.publicUrl
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setAlreadyRegistered(false)

    const cleanName = fullName.trim()
    const cleanHandle = sanitizeHandle(username)

    if (!cleanName) {
      setErrorMsg('Please enter your name.')
      return
    }

    if (cleanHandle.length < 3) {
      setErrorMsg('Your @handle must be at least 3 characters (letters, numbers, underscores).')
      return
    }

    if (!isPasswordValid) {
      setErrorMsg('Please meet all password requirements before continuing.')
      return
    }

    if (!avatarFile) {
      setErrorMsg('Please upload a profile picture before signing up.')
      return
    }

    if (photoFiles.length < MIN_PHOTOS) {
      setErrorMsg(
        `Please upload at least ${MIN_PHOTOS} photos (${photoFiles.length}/${MIN_PHOTOS} added).`
      )
      return
    }

    setLoading(true)

    // 1. Check if handle or full name is already taken
    const { data: existingHandle } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', cleanHandle)
      .maybeSingle()

    if (existingHandle) {
      setErrorMsg(`@${cleanHandle} is already taken. Please choose another handle.`)
      setLoading(false)
      return
    }

    const { data: existingName } = await supabase
      .from('profiles')
      .select('id')
      .ilike('full_name', cleanName)
      .maybeSingle()

    if (existingName) {
      setErrorMsg(`"${cleanName}" is already registered. Please use a unique display name.`)
      setLoading(false)
      return
    }

    // 2. Create auth user
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: cleanName,
          username: cleanHandle,
          role,
        },
      },
    })

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        setAlreadyRegistered(true)
        setErrorMsg('An account with this email already exists.')
      } else {
        setErrorMsg(error.message)
      }
      setLoading(false)
      return
    }

    // 3. Upload avatar + 5+ required photos & save to profile row
    if (data.user) {
      try {
        const avatarUrl = await uploadToProfileMedia(avatarFile, 'avatars', data.user.id)
        const photoUrls = await Promise.all(
          photoFiles.map((file) => uploadToProfileMedia(file, 'photos', data.user!.id))
        )

        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: cleanName,
          username: cleanHandle,
          role,
          avatar_url: avatarUrl,
          photos: photoUrls,
        })
      } catch {
        setErrorMsg(
          'Your account was created, but some photos failed to upload. Please try uploading them in your Profile.'
        )
        setLoading(false)
        return
      }
    }

    router.push('/dashboard/profile')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center">
      <main className="w-full max-w-md px-6 pb-20 flex flex-col">
        <section className="pt-6 pb-8 text-center">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Join Pull Up
          </h1>
        </section>

        <form onSubmit={handleSignup} className="space-y-5">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">
              Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your unique name or stage name"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
            />
          </div>

          {/* Unique Handle */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">
              Handle
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                @
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(sanitizeHandle(e.target.value))}
                placeholder="yourhandle"
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 pl-8 pr-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
            />
          </div>

          {/* Password with Limitations */}
          <div>
            <label className="block text-xs font-semibold text-neutral-400 mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, uppercase, number & symbol"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
            />

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
              <span className={hasMinLength ? 'text-emerald-400' : 'text-neutral-500'}>
                {hasMinLength ? '✓' : '•'} 8+ characters
              </span>
              <span className={hasUppercase ? 'text-emerald-400' : 'text-neutral-500'}>
                {hasUppercase ? '✓' : '•'} 1 uppercase letter
              </span>
              <span className={hasLowercase ? 'text-emerald-400' : 'text-neutral-500'}>
                {hasLowercase ? '✓' : '•'} 1 lowercase letter
              </span>
              <span className={hasNumber ? 'text-emerald-400' : 'text-neutral-500'}>
                {hasNumber ? '✓' : '•'} 1 number
              </span>
              <span className={hasSpecial ? 'text-emerald-400' : 'text-neutral-500'}>
                {hasSpecial ? '✓' : '•'} 1 special character (!@#$)
              </span>
            </div>
          </div>

          {/* Mandatory Profile Picture */}
          <div className="space-y-2 pt-2">
            <label className="block text-xs font-semibold text-neutral-400">
              Profile Picture (Required)
            </label>
            <div className="flex items-center gap-4">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Profile preview"
                  className="h-14 w-14 rounded-2xl object-cover border border-neutral-700 shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-2xl border border-dashed border-neutral-700 bg-neutral-900 flex items-center justify-center text-xs text-neutral-500 shrink-0">
                  Photo
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-neutral-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Mandatory 5+ Photos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-neutral-400">
                Photos ({photoFiles.length}/{MIN_PHOTOS} Required)
              </label>
              {photoFiles.length >= MIN_PHOTOS && (
                <span className="text-[11px] font-semibold text-emerald-400">
                  ✓ Ready
                </span>
              )}
            </div>

            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
              className="w-full text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-neutral-700 cursor-pointer"
            />

            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-2">
                {photoPreviews.map((src, i) => (
                  <div key={src} className="relative group aspect-square">
                    <img
                      src={src}
                      alt={`Upload ${i + 1}`}
                      className="h-full w-full rounded-lg object-cover border border-neutral-800"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-black border border-neutral-700 text-[10px] font-bold text-white flex items-center justify-center hover:bg-red-600 transition cursor-pointer"
                      aria-label="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-800 bg-red-950/60 px-4 py-3 text-xs text-red-300 space-y-2">
              <p>{errorMsg}</p>
              {alreadyRegistered && (
                <Link
                  href="/login"
                  className="inline-block font-bold underline text-white"
                >
                  Log in to your existing account →
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-white py-4 text-xs font-bold tracking-wide text-black hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Continue'}
          </button>
        </form>

        <hr className="border-neutral-800 my-8" />

        <div className="text-center space-y-3">
          <p className="text-xs text-neutral-400">Already have an account?</p>
          <Link
            href="/login"
            className="block w-full rounded-xl border border-neutral-800 bg-neutral-950 py-3.5 text-xs font-bold tracking-wide text-white hover:border-neutral-600 transition"
          >
            Log In
          </Link>
        </div>
      </main>
    </div>
  )
}
