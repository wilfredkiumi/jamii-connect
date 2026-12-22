'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  requestPasswordReset,
  confirmPasswordReset,
  resendVerificationCode,
} from '@/lib/amplify/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { recallAuthEmail, rememberAuthEmail } from '@/lib/auth-email'
import { Loader2 } from 'lucide-react'

function ForgotPasswordForm() {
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
  const [step, setStep] = useState<'request' | 'confirm'>('request')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await requestPasswordReset(email.trim())
      // Same message whether or not the account exists, so the form cannot be
      // used to find out who is a member.
      toast.success('If that email has an account, a reset code is on its way.')
      setStep('confirm')
    } catch (error: unknown) {
      const name = error instanceof Error ? error.name : ''
      const message = error instanceof Error ? error.message : ''
      if (name === 'UserNotFoundException') {
        toast.success('If that email has an account, a reset code is on its way.')
        setStep('confirm')
      } else if (
        name === 'InvalidParameterException' &&
        message.includes('no registered/verified email')
      ) {
        // The account exists but its email was never verified (sign-up code
        // never entered), so Cognito will not send a reset code. Verify the
        // email first, then come back here to reset.
        try {
          await resendVerificationCode(email.trim())
        } catch {
          // Fall through: the verify page has its own resend button.
        }
        toast.info('Please verify your email first. We have sent you a new code.')
        rememberAuthEmail(email)
        router.push('/verify-email?next=reset')
      } else {
        toast.error(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await confirmPasswordReset(email.trim(), code.trim(), newPassword)
      toast.success('Password changed. Please log in.')
      rememberAuthEmail(email)
      router.push('/login')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not reset your password.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--clay-50)] p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Reset your password</h1>
          <p className="text-[var(--clay-600)]">
            {step === 'request'
              ? 'Enter your email and we will send you a reset code.'
              : 'Enter the code from your email and choose a new password.'}
          </p>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-5">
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
            <Button
              type="submit"
              className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Send reset code
            </Button>
          </form>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="code">Reset code</Label>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput
                id="new-password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Change password
            </Button>
          </form>
        )}

        <p className="text-sm text-center text-[var(--clay-600)]">
          <Link href="/login" className="text-[var(--terracotta)] hover:underline font-medium">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPasswordForm />
    </Suspense>
  )
}
