'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { startPhoneVerification, confirmPhoneVerification } from '@/lib/api/client'
import { useTrust } from '@/hooks/use-trust'

export default function VerifyPhonePage() {
  const router = useRouter()
  const { trust, reload } = useTrust()
  const [phone, setPhone] = useState('+44 ')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { data, error } = await startPhoneVerification(phone)
    setBusy(false)
    if (error || !data) {
      toast.error(error?.message || 'We couldn’t send a code')
      return
    }
    setSentTo(data.phone)
    setCode('')
    toast.success(`Code sent to ${data.phone}`)
  }

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await confirmPhoneVerification(code)
    setBusy(false)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Number verified')
    await reload()
    router.push('/dashboard')
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[var(--terracotta)]" />
            Verify your mobile number
          </CardTitle>
          <CardDescription>
            One account per number keeps fake accounts out. We only use it for this code, and other members never see it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {trust?.phone_verified && (
            <p className="text-sm">
              Your number {trust.phone} is verified. You can verify a different number below if it has changed.
            </p>
          )}

          <form onSubmit={send} className="space-y-3">
            <Label htmlFor="phone">Mobile number, with country code</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+44 7400 123456"
              required
            />
            <Button type="submit" variant={sentTo ? 'outline' : 'default'} disabled={busy} className="w-full">
              {busy && !sentTo ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {sentTo ? 'Send a new code' : 'Text me a code'}
            </Button>
          </form>

          {sentTo && (
            <form onSubmit={confirm} className="space-y-3">
              <Label htmlFor="code">6-digit code sent to {sentTo}</Label>
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
              />
              <Button
                type="submit"
                disabled={busy || code.length !== 6}
                className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
              >
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Verify
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
