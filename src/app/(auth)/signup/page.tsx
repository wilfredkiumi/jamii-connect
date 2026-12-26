'use client'

import { useState, useEffect, Suspense } from 'react'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signUpUser } from '@/lib/amplify/auth'
import { rememberAuthEmail } from '@/lib/auth-email'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { safeCallbackUrl, withCallback } from '@/lib/safe-redirect'
import { rememberInvite, claimPendingInvitation } from '@/lib/invitations-client'
import { DiasporaRulesNotice, ResidenceWarning } from '@/components/features/DiasporaNotice'
import { applyPendingCountries, rememberSignupCountries, ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES } from '@/lib/pending-countries'
import { applyPendingNews, rememberSignupNews } from '@/lib/pending-news'
import { CountryPicker } from '@/components/features/CountryPicker'
import { Loader2 } from 'lucide-react'

function SignUpForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [wantsNews, setWantsNews] = useState(false)
  const [country, setCountry] = useState('')
  const [heritage, setHeritage] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const refCode = searchParams.get('ref')
  // Only follow same-site paths, so a crafted link cannot send members off-site after login.
  const callbackUrl = safeCallbackUrl(searchParams.get('callbackUrl'))

  // Keep the invite code through email verification; it is claimed at first sign-in.
  useEffect(() => {
    if (refCode) rememberInvite(refCode)
  }, [refCode])

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!country) {
      toast.error('Please tell us which country you live in now.')
      return
    }
    if (!agreed) {
      toast.error('Please confirm you are 16 or over and accept the Terms and Privacy Policy.')
      return
    }
    setIsLoading(true)
    // Saved onto the profile at first sign-in, once the account exists.
    rememberSignupCountries({ country, heritage })
    rememberSignupNews(email, wantsNews)

    try {
      const { userId, isSignUpComplete, nextStep } = await signUpUser(email, password, firstName, lastName)

      if (isSignUpComplete) {
        await Promise.all([claimPendingInvitation(), applyPendingCountries(), applyPendingNews(email)])
        toast.success('Account created successfully! Welcome to Join Jamii.')
        router.push(callbackUrl)
      } else if (nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
        toast.success('Account created! Please check your email to verify your account.')
        rememberAuthEmail(email)
        router.push(withCallback('/verify-email', callbackUrl))
      } else {
        toast.error('Account creation requires additional steps')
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
            Karibu! Join the community
          </h1>
          <p className="text-[var(--clay-200)] text-lg leading-relaxed">
            Become part of a vibrant network of African &amp; Caribbean diaspora communities.
            Find events, connect with professionals, and stay rooted in your heritage.
          </p>
          <div className="pt-8 border-t border-[var(--clay-800)]">
            <p className="text-[var(--clay-300)] text-sm italic">
              &ldquo;Mtu ni watu&rdquo; &mdash; A person is people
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
              Create your account
            </h2>
            <p className="text-[var(--clay-600)]">
              Join the African &amp; Caribbean diaspora community
            </p>
          </div>

          <form onSubmit={handleSignUp} className="space-y-5">
            <DiasporaRulesNotice />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-[var(--clay-800)]">First Name</Label>
                <Input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className="border-[var(--clay-200)] focus:border-[var(--terracotta)] focus:ring-[var(--terracotta)]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-[var(--clay-800)]">Last Name</Label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Kamau"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="border-[var(--clay-200)] focus:border-[var(--terracotta)] focus:ring-[var(--terracotta)]"
                />
              </div>
            </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country" className="text-[var(--clay-800)]">Where do you live now?</Label>
                <CountryPicker id="country" value={country} onChange={setCountry} countries={RESIDENCE_COUNTRIES} placeholder="Country you live in" />
                <ResidenceWarning country={country} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="heritage" className="text-[var(--clay-800)]">Where are you from?</Label>
                <CountryPicker id="heritage" value={heritage} onChange={setHeritage} countries={ORIGIN_COUNTRIES} placeholder="Country of origin" />
              </div>
            </div>
            <p className="text-xs text-[var(--clay-500)] -mt-3">Where you live is required; where you’re from is optional. We use these to find your people: Nigerians in Birmingham, Kenyans in Toronto.</p>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[var(--clay-800)]">Password</Label>
              <PasswordInput
                id="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="border-[var(--clay-200)] focus:border-[var(--terracotta)] focus:ring-[var(--terracotta)]"
              />
            </div>
            <p className="text-xs text-[var(--clay-500)] -mt-3">At least 8 characters, with upper and lower case letters, a number and a symbol.</p>
            <div className="flex items-start gap-3">
              <input
                id="agree"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--terracotta)]"
              />
              <label htmlFor="agree" className="text-sm text-[var(--clay-700)] leading-snug">
                I am 16 or over and I agree to the{' '}
                <Link href="/terms" target="_blank" className="text-[var(--terracotta)] hover:underline">
                  Terms of Use
                </Link>{' '}
                and{' '}
                <Link href="/privacy" target="_blank" className="text-[var(--terracotta)] hover:underline">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>
            <div className="flex items-start gap-3">
              <input
                id="news"
                type="checkbox"
                checked={wantsNews}
                onChange={(e) => setWantsNews(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--terracotta)]"
              />
              <label htmlFor="news" className="text-sm text-[var(--clay-700)] leading-snug">
                Email me news and offers from Join Jamii. Optional, and you can stop at any time.
              </label>
            </div>
            <Button
              type="submit"
              className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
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
            Already have an account?{' '}
            <Link href={withCallback('/login', callbackUrl)} className="text-[var(--terracotta)] hover:underline font-medium">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={null}>
      <SignUpForm />
    </Suspense>
  )
}
