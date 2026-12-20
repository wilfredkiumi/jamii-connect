'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, CheckCircle2, Clock, Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { MARKETING_TOPICS } from '@/lib/business/config'

interface Business {
  profile_id: string
  company_name: string
  registration_number: string | null
  registration_country: string | null
  website: string
  domain: string
  work_email: string
  email_verified_at: string | null
  category: string
  description: string | null
  contact_name: string | null
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended'
  review_note: string | null
}

interface Lead {
  id: string
  member_name: string | null
  message: string
  contact_email: string
  contact_phone: string | null
  created_at: string
}

const EMPTY = {
  company_name: '',
  website: '',
  work_email: '',
  registration_number: '',
  registration_country: '',
  category: 'banking',
  description: '',
  contact_name: '',
}

async function api<T>(path: string, init?: RequestInit): Promise<{ data: T | null; error: string | null }> {
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json' } })
  const body = await res.json().catch(() => ({}))
  return res.ok ? { data: body as T, error: null } : { data: null, error: body.error || 'Something went wrong' }
}

/** Apply for, verify and manage a business account. */
export default function BusinessPage() {
  const [business, setBusiness] = useState<Business | null | undefined>(undefined)
  const [form, setForm] = useState(EMPTY)
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [leads, setLeads] = useState<Lead[]>([])

  const load = useCallback(async () => {
    const { data } = await api<{ business: Business | null }>('/api/business')
    const b = data?.business ?? null
    setBusiness(b)
    if (b) {
      setForm({
        company_name: b.company_name,
        website: b.website,
        work_email: b.work_email,
        registration_number: b.registration_number ?? '',
        registration_country: b.registration_country ?? '',
        category: b.category,
        description: b.description ?? '',
        contact_name: b.contact_name ?? '',
      })
      if (b.status === 'approved') {
        const res = await api<{ leads: Lead[] }>('/api/business/leads')
        setLeads(res.data?.leads ?? [])
      }
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { data, error } = await api<{ business: Business }>('/api/business', { method: 'PUT', body: JSON.stringify(form) })
    setBusy(false)
    if (error || !data) return toast.error(error)
    setBusiness(data.business)
    setCodeSent(false)
    toast.success('Saved. Now confirm your work email.')
  }

  const sendCode = async () => {
    setBusy(true)
    const { error } = await api('/api/business/verify', { method: 'POST' })
    setBusy(false)
    if (error) return toast.error(error)
    setCodeSent(true)
    toast.success(`Code sent to ${business?.work_email}`)
  }

  const confirmCode = async () => {
    setBusy(true)
    const { error } = await api('/api/business/verify', { method: 'PUT', body: JSON.stringify({ code }) })
    setBusy(false)
    if (error) return toast.error(error)
    toast.success('Work email confirmed')
    setCode('')
    load()
  }

  const submit = async () => {
    setBusy(true)
    const { error } = await api('/api/business/submit', { method: 'POST' })
    setBusy(false)
    if (error) return toast.error(error)
    toast.success('Sent to our team for review')
    load()
  }

  if (business === undefined) {
    return <div className="container mx-auto px-4 py-10 text-sm text-muted-foreground">Loading…</div>
  }

  const editable = !business || business.status === 'draft' || business.status === 'rejected'
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  return (
    <div className="container mx-auto px-4 py-10 max-w-2xl space-y-6">
      <div>
        <h1 className="text-display text-3xl font-bold text-[var(--clay)] flex items-center gap-2">
          <Building2 className="h-7 w-7 text-[var(--gold)]" /> Join Jamii for business
        </h1>
        <p className="text-muted-foreground mt-2">
          Banks, money transfer, property, travel and other brands serving the African and Caribbean diaspora can reach
          members here, clearly labelled as a business. We verify every business: you’ll confirm an email on your
          company’s own domain, and our team approves you before you go live. Use a separate Join Jamii account for your business, not your personal one.
        </p>
      </div>

      {business?.status === 'pending' && (
        <Card>
          <CardContent className="pt-6 flex items-start gap-3">
            <Clock className="h-5 w-5 text-[var(--gold)] mt-0.5" />
            <p className="text-sm">
              <strong>{business.company_name}</strong> is with our team for review. We’ll notify you when it’s approved,
              usually within two working days.
            </p>
          </CardContent>
        </Card>
      )}

      {business?.status === 'suspended' && (
        <Card>
          <CardContent className="pt-6 text-sm">
            This business account is suspended. <Link href="/contact" className="underline">Contact us</Link> to find out more.
          </CardContent>
        </Card>
      )}

      {business?.status === 'rejected' && business.review_note && (
        <Card className="border-amber-300">
          <CardContent className="pt-6 text-sm">
            <strong>Our team asked for changes:</strong> {business.review_note}
          </CardContent>
        </Card>
      )}

      {business?.status === 'approved' && (
        <>
          <Card>
            <CardContent className="pt-6 space-y-2 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-5 w-5 text-green-600" /> {business.company_name} is a verified business
              </p>
              <p className="text-muted-foreground">
                Your posts, jobs, services and events show a Business label. Members can send enquiries from{' '}
                <Link href={`/profile/${business.profile_id}`} className="underline">your page</Link>. To reach members
                who’ve opted in to {MARKETING_TOPICS.find((t) => t.id === business.category)?.label.toLowerCase()} by
                email, or to feature your listings, <Link href="/contact" className="underline">talk to us</Link>.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Enquiries ({leads.length})</CardTitle>
              <CardDescription>Members who asked for information. Please only use their details to reply.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {leads.length === 0 && <p className="text-sm text-muted-foreground">No enquiries yet.</p>}
              {leads.map((l) => (
                <div key={l.id} className="rounded-md border p-3 text-sm space-y-1">
                  <p className="font-medium">
                    {l.member_name || 'A member'}{' '}
                    <span className="text-xs text-muted-foreground">
                      {new Date(l.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </p>
                  <p className="whitespace-pre-wrap">{l.message}</p>
                  <p className="text-xs">
                    <a href={`mailto:${l.contact_email}`} className="underline">{l.contact_email}</a>
                    {l.contact_phone && ` · ${l.contact_phone}`}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {editable && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">1. Your company</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="company_name">Company name</Label>
                  <Input id="company_name" value={form.company_name} onChange={set('company_name')} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="website">Website</Label>
                  <Input id="website" value={form.website} onChange={set('website')} placeholder="equitybank.co.ke" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="work_email">Work email on that domain</Label>
                  <Input id="work_email" type="email" value={form.work_email} onChange={set('work_email')} placeholder="diaspora@equitybank.co.ke" required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contact_name">Your name and role</Label>
                  <Input id="contact_name" value={form.contact_name} onChange={set('contact_name')} placeholder="Jane Doe, Diaspora Marketing" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="registration_number">Company registration number</Label>
                  <Input id="registration_number" value={form.registration_number} onChange={set('registration_number')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="registration_country">Country of registration</Label>
                  <Input id="registration_country" value={form.registration_country} onChange={set('registration_country')} placeholder="Kenya" />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="category">What do you offer the diaspora?</Label>
                <select
                  id="category"
                  value={form.category}
                  onChange={set('category')}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {MARKETING_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="description">About your business</Label>
                <Textarea id="description" value={form.description} onChange={set('description')} rows={4} maxLength={1000} />
              </div>
              <p className="text-xs text-muted-foreground">
                Gmail, Outlook and other free email addresses can’t be used. Your work email must be on your website’s domain.
              </p>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {editable && business && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">2. Confirm {business.work_email}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {business.email_verified_at ? (
              <p className="text-sm flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" /> Confirmed
              </p>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={sendCode} disabled={busy}>
                  <Mail className="h-4 w-4 mr-2" /> {codeSent ? 'Send a new code' : 'Email me a code'}
                </Button>
                {codeSent && (
                  <div className="flex gap-2">
                    <Input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      aria-label="Verification code"
                    />
                    <Button type="button" onClick={confirmCode} disabled={busy || code.length !== 6}>Confirm</Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {editable && business?.email_verified_at && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">3. Send for approval</CardTitle>
            <CardDescription>Our team checks your company and website before you go live.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={submit} disabled={busy} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
              Submit {business.company_name}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
