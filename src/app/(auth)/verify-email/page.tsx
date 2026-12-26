'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { completeAutoSignIn, confirmSignUpUser, resendVerificationCode } from '@/lib/amplify/auth'
import { claimPendingInvitation } from '@/lib/invitations-client'
import { applyPendingCountries } from '@/lib/pending-countries'
import { applyPendingNews } from '@/lib/pending-news'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { recallAuthEmail, rememberAuthEmail } from '@/lib/auth-email'
import { safeCallbackUrl, withCallback } from '@/lib/safe-redirect'
import { Loader2 } from 'lucide-react'

function VerifyEmailForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Same-site paths only, as on the log-in page.
  const callbackUrl = safeCallbackUrl(searchParams.get('callbackUrl'))
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  // Prefilled from the previous auth page (sessionStorage, not the URL). ?email= still works for old links.
  useEffect(() => {
    if (!searchParams.get('email')) {
      const remembered = recallAuthEmail()
      if (remembered) setEmail(remembered)
    }
  }, [searchParams])
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const { isSignUpComplete, nextStep } = await confirmSignUpUser(email.trim(), code.trim())
      if (isSignUpComplete) {
        if (searchParams.get('next') === 'reset') {
          toast.success('Email verified. Now set a new password.')
          rememberAuthEmail(email)
          router.push('/forgot-password')
        } else if (nextStep?.signUpStep === 'COMPLETE_AUTO_SIGN_IN' && (await completeAutoSignIn())) {
          await Promise.all([claimPendingInvitation(), applyPendingCountries(), applyPendingNews(email)])
          toast.success('Email verified. Karibu!')
          // Full load so the server sees the new session cookies.
          window.location.assign(callbackUrl)
        } else {
          toast.success('Email verified. Please log in.')
          rememberAuthEmail(email)
          router.push(withCallback('/login', callbackUrl))
        }
      } else {
        toast.error('Verification needs another step. Please try logging in.')
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'That code did not work. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    if (!email) {
      toast.error('Enter your email address first.')
      return
    }
    setIsResending(true)
    try {
      await resendVerificationCode(email.trim())
      toast.success('A new code is on its way. Check your inbox and spam folder.')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not resend the code.')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--clay-50)] p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Check your email</h1>
          <p className="text-[var(--clay-600)]">
            We sent a 6-digit code to verify your email address. Enter it below to finish
            creating your account.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">Verification code</Label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              maxLength={10}
            />
          </div>
          <Button
            type="submit"
            className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Verify email
          </Button>
        </form>

        <div className="text-sm text-center text-[var(--clay-600)] space-y-2">
          <p>
            Didn&apos;t get it?{' '}
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="text-[var(--terracotta)] hover:underline font-medium disabled:opacity-50"
            >
              {isResending ? 'Sending…' : 'Send a new code'}
            </button>
          </p>
          <p>
            Already verified?{' '}
            <Link href="/login" className="text-[var(--terracotta)] hover:underline font-medium">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailForm />
    </Suspense>
  )
}
