'use client'

import { useEffect, useState, Suspense } from 'react'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signInUser, resendVerificationCode } from '@/lib/amplify/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { recallAuthEmail, rememberAuthEmail } from '@/lib/auth-email'
import { safeCallbackUrl, withCallback } from '@/lib/safe-redirect'
import { claimPendingInvitation } from '@/lib/invitations-client'
import { applyPendingCountries } from '@/lib/pending-countries'
import { applyPendingNews } from '@/lib/pending-news'
import { Loader2 } from 'lucide-react'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  // Prefilled from the previous auth page (sessionStorage, not the URL). ?email= still works for old links.
  useEffect(() => {
    if (!searchParams.get('email')) {
      const remembered = recallAuthEmail()
      if (remembered) setEmail(remembered)
    }
  }, [searchParams])
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  // Only follow same-site paths, so a crafted link cannot send members off-site after login.
  const callbackUrl = safeCallbackUrl(searchParams.get('callbackUrl'))

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const { isSignedIn, nextStep } = await signInUser(email, password)

      if (isSignedIn) {
        await Promise.all([claimPendingInvitation(), applyPendingCountries(), applyPendingNews(email)])
        toast.success('Signed in')
        // Full navigation so the header and cached viewer pick up the new session.
        window.location.assign(callbackUrl)
      } else if (nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
        // Sign-in doesn't send a code itself, so send a fresh one for the verify page.
        try {
          await resendVerificationCode(email.trim())
        } catch {
          // The verify page has its own resend button.
        }
        toast.info('Please verify your email address first. We have sent you a new code.')
        rememberAuthEmail(email)
        router.push(withCallback('/verify-email', callbackUrl))
      } else if (nextStep?.signInStep === 'RESET_PASSWORD') {
        rememberAuthEmail(email)
        router.push('/forgot-password')
      } else if (nextStep) {
        toast.error('Additional authentication steps required')
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Something went wrong. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-[var(--clay)] flex-col justify-center items-center p-12 text-white">
        <div className="max-w-md space-y-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
<img src="/jamii-icon-512.png" alt="Join Jamii" className="w-20 h-20 rounded-2xl mb-8" />
          <h1 className="text-display text-4xl font-bold text-white">
            Welcome back to Join Jamii
          </h1>
          <p className="text-[var(--clay-200)] text-lg leading-relaxed">
            Your home away from home. Reconnect with your African &amp; Caribbean diaspora
            community, share experiences, and grow together.
          </p>
          <div className="pt-8 border-t border-[var(--clay-800)]">
            <p className="text-[var(--clay-300)] text-sm italic">
              &ldquo;Umoja ni nguvu&rdquo; &mdash; Unity is strength
            </p>
          </div>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center bg-[var(--clay-50)] px-4 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile branding */}
          <div className="lg:hidden flex justify-center mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
<img src="/jamii-icon-512.png" alt="Join Jamii" className="w-16 h-16 rounded-2xl" />
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-display text-3xl font-bold text-[var(--clay)]">
              Sign in
            </h2>
            <p className="text-[var(--clay-600)]">
              Enter your credentials to access your account
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[var(--clay-800)]">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="border-[var(--clay-200)] focus:border-[var(--terracotta)] focus:ring-[var(--terracotta)]"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[var(--clay-800)]">Password</Label>
                <Link
                  href="/forgot-password"
                  onClick={() => email && rememberAuthEmail(email)}
                  className="text-sm text-[var(--terracotta)] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="border-[var(--clay-200)] focus:border-[var(--terracotta)] focus:ring-[var(--terracotta)]"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[var(--clay-200)]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[var(--clay-50)] px-2 text-[var(--clay-400)]">Or continue with</span>
            </div>
          </div>

          <Button variant="outline" className="w-full border-[var(--clay-200)] text-[var(--clay-800)] hover:bg-[var(--clay-100)]" disabled>
            Continue with Google (Coming Soon)
          </Button>

          <p className="text-sm text-[var(--clay-600)] text-center">
            Don&apos;t have an account?{' '}
            <Link href={withCallback('/signup', callbackUrl)} className="text-[var(--terracotta)] hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-[var(--terracotta)]" /></div>}>
      <LoginForm />
    </Suspense>
  )
}
