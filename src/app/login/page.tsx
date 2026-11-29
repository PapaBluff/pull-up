'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return '/search'
  if (!rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/search'
  }
  return rawNext
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = getSafeNextPath(searchParams.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const supabase = createClient()

    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        router.replace(nextPath)
      }
    })

    return () => {
      active = false
    }
  }, [router, nextPath])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
      return
    }

    router.push(nextPath)
    router.refresh()
  }

  const signupHref =
    nextPath !== '/search'
      ? `/signup?next=${encodeURIComponent(nextPath)}`
      : '/signup'

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between px-6 py-8">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link href="/search" className="text-xl font-black tracking-tight">
          PULL UP
        </Link>
        <Link
          href={signupHref}
          className="text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition"
        >
          Create Account
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-10">
        <div className="space-y-2 mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">
            Welcome Back
          </p>
          <h1 className="text-3xl font-black tracking-tight">Log in to PULL UP</h1>
          <p className="text-sm text-neutral-400">
            Sign in to explore talent, manage your profile, and track dispatches.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white transition"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-950/60 border border-red-800 px-4 py-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-white text-black font-extrabold text-xs uppercase tracking-wider py-4 hover:bg-neutral-200 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Log In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-400">
          New to PULL UP?{' '}
          <Link href={signupHref} className="text-white font-semibold underline">
            Sign up
          </Link>
        </p>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-xs text-neutral-600">
        PULL UP Dispatch Network
      </footer>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black text-white flex items-center justify-center text-xs uppercase tracking-widest text-neutral-500">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
