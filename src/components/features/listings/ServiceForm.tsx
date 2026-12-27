'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { ListingWriter } from './ListingWriter'
import type { Service } from '@/types/database'
import { LISTING_COUNTRIES, currencyForCountry } from '@jamii/validation'

const categories = [
  'Legal',
  'Financial Services',
  'Technology',
  'Creative Services',
  'Food & Catering',
  'Shops & Groceries',
  'Healthcare',
  'Education',
  'Real Estate',
  'Marketing',
  'Consulting',
  'Translation',
  'Business Services',
  'Other',
]

const countries = LISTING_COUNTRIES

const pricingTypes = ['fixed', 'hourly', 'project', 'consultation']
const currencies = ['GBP', 'USD', 'EUR', 'CAD', 'AUD']

interface ServiceFormData {
  service_name: string
  category: string
  country: string
  description: string
  contact_phone: string
  contact_email: string
  website: string
  location: string
  service_area: string[]
  pricing_type: string
  pricing_amount: string
  pricing_currency: string
}

/** Create a service listing, or edit one when `existing` is given. */
export function ServiceForm({ existing }: { existing?: Service }) {
  const router = useRouter()
  const editing = Boolean(existing)
  const [loading, setLoading] = useState(false)
  const [currentArea, setCurrentArea] = useState('')

  const [formData, setFormData] = useState<ServiceFormData>({
    service_name: existing?.service_name ?? '',
    category: existing?.category ?? '',
    country: existing?.country ?? '',
    description: existing?.description ?? '',
    contact_phone: existing?.contact_phone ?? '',
    contact_email: existing?.contact_email ?? '',
    website: existing?.website ?? '',
    location: existing?.location ?? '',
    service_area: existing?.service_area ?? [],
    pricing_type: existing?.pricing_type ?? 'fixed',
    pricing_amount: existing?.pricing_amount != null ? String(existing.pricing_amount) : '',
    pricing_currency: existing?.pricing_currency ?? 'GBP',
  })

  const handleInputChange = (field: keyof ServiceFormData, value: string) => {
    // A new listing takes the currency of the country it's in.
    const currency = field === 'country' && !existing ? currencyForCountry(String(value)) : null
    setFormData((prev) => ({ ...prev, [field]: value, ...(currency && { pricing_currency: currency }) }))
  }

  const addServiceArea = () => {
    const area = currentArea.trim()
    if (area && !formData.service_area.includes(area)) {
      setFormData((prev) => ({ ...prev, service_area: [...prev.service_area, area] }))
      setCurrentArea('')
    }
  }

  const removeServiceArea = (area: string) => {
    setFormData((prev) => ({
      ...prev,
      service_area: prev.service_area.filter((a) => a !== area),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.service_name || !formData.category || !formData.description) {
      toast.error('Please fill in the service name, category, and description.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        ...formData,
        pricing_amount: formData.pricing_amount ? Number(formData.pricing_amount) : null,
      }
      const res = await fetch(editing ? `/api/services/${existing!.id}` : '/api/services', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || 'Failed to save service')
      }
      const saved = await res.json()
      toast.success(editing ? 'Changes saved' : 'Your service is listed!')
      router.push(editing ? '/my-listings?tab=services' : `/services/${saved.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save service')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link
        href={editing ? '/my-listings?tab=services' : '/services'}
        className="inline-flex items-center text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)] mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        {editing ? 'Back to my listings' : 'Back to services'}
      </Link>

      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">
        {editing ? 'Edit your service' : 'List your service'}
      </h1>
      <p className="text-[var(--clay-600)] mb-8">
        {editing
          ? 'Changes show in the services directory straight away.'
          : 'Offer a professional service to the diaspora community. Your listing will appear in the services directory.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Service details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!editing && (
              <ListingWriter
                kind="service"
                context={{ service_name: formData.service_name, category: formData.category, location: formData.location }}
                onDraft={(d) =>
                  setFormData((prev) => ({ ...prev, service_name: prev.service_name || d.title, description: d.description }))
                }
              />
            )}
            <div className="space-y-2">
              <Label htmlFor="service_name">Service name *</Label>
              <Input
                id="service_name"
                value={formData.service_name}
                onChange={(e) => handleInputChange('service_name', e.target.value)}
                required
                placeholder="e.g. Immigration advice, Catering, Web design"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => handleInputChange('category', v)}
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Select
                  value={formData.country}
                  onValueChange={(v) => handleInputChange('country', v)}
                >
                  <SelectTrigger id="country">
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                required
                rows={5}
                placeholder="Describe what you offer, your experience, and what makes your service great."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="City, region, or 'Remote'"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="service_area">Service areas</Label>
              <div className="flex gap-2">
                <Input
                  id="service_area"
                  value={currentArea}
                  onChange={(e) => setCurrentArea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addServiceArea()
                    }
                  }}
                  placeholder="Add a city or region and press Enter"
                />
                <Button type="button" variant="outline" onClick={addServiceArea}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.service_area.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.service_area.map((area) => (
                    <span
                      key={area}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--clay-100)] text-sm text-[var(--clay-700)]"
                    >
                      {area}
                      <button
                        type="button"
                        onClick={() => removeServiceArea(area)}
                        aria-label={`Remove ${area}`}
                        className="text-[var(--clay-500)] hover:text-[var(--terracotta)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="pricing_type">Pricing type</Label>
                <Select
                  value={formData.pricing_type}
                  onValueChange={(v) => handleInputChange('pricing_type', v)}
                >
                  <SelectTrigger id="pricing_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pricingTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pricing_amount">Amount</Label>
                <Input
                  id="pricing_amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.pricing_amount}
                  onChange={(e) => handleInputChange('pricing_amount', e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pricing_currency">Currency</Label>
                <Select
                  value={formData.pricing_currency}
                  onValueChange={(v) => handleInputChange('pricing_currency', v)}
                >
                  <SelectTrigger id="pricing_currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contact_email">Email</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) => handleInputChange('contact_email', e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_phone">Phone</Label>
                <Input
                  id="contact_phone"
                  value={formData.contact_phone}
                  onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                  placeholder="With country code, e.g. +1 or +44"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                type="url"
                value={formData.website}
                onChange={(e) => handleInputChange('website', e.target.value)}
                placeholder="https://..."
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            {loading ? 'Saving...' : editing ? 'Save changes' : 'List service'}
          </Button>
        </div>
      </form>
    </div>
  )
}
