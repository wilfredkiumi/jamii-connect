'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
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
import { format } from 'date-fns'
import type { Event } from '@/types/database'
import { LISTING_COUNTRIES, currencyForCountry } from '@jamii/validation'

const eventTypes = [
  { value: 'conference', label: 'Conference' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'networking', label: 'Networking' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'business', label: 'Business' },
  { value: 'social', label: 'Social' },
]

const countries = LISTING_COUNTRIES

const currencies = ['GBP', 'USD', 'EUR', 'CAD', 'AUD', 'NGN', 'GHS', 'KES', 'ZAR', 'JMD']

interface EventFormData {
  title: string
  description: string
  image_url: string
  start_date: string
  end_date: string
  location: string
  country: string
  is_virtual: boolean
  event_type: string
  price: string
  currency: string
  max_attendees: string
  is_free: boolean
  registration_url: string
  tags: string[]
}

/** The value a datetime-local input expects, in the browser's time zone. */
const toLocalInput = (iso: string | null | undefined) =>
  iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : ''

/** Create an event, or edit one when `existing` is given. */
export function EventForm({ existing }: { existing?: Event }) {
  const router = useRouter()
  const editing = Boolean(existing)
  const [loading, setLoading] = useState(false)
  const [currentTag, setCurrentTag] = useState('')

  const [formData, setFormData] = useState<EventFormData>({
    title: existing?.title ?? '',
    description: existing?.description ?? '',
    image_url: existing?.image_url ?? '',
    start_date: toLocalInput(existing?.start_date),
    end_date: toLocalInput(existing?.end_date),
    location: existing?.location ?? '',
    country: existing?.country ?? '',
    is_virtual: existing?.is_virtual ?? false,
    event_type: existing?.event_type ?? 'networking',
    price: existing?.price != null ? String(existing.price) : '',
    currency: existing?.currency ?? 'GBP',
    max_attendees: existing?.max_attendees != null ? String(existing.max_attendees) : '',
    is_free: existing?.is_free ?? true,
    registration_url: existing?.registration_url ?? '',
    tags: existing?.tags ?? [],
  })

  const handleInputChange = (field: keyof EventFormData, value: string | boolean) => {
    // A new listing takes the currency of the country it's in.
    const currency = field === 'country' && !existing ? currencyForCountry(String(value)) : null
    setFormData((prev) => ({ ...prev, [field]: value, ...(currency && { currency: currency }) }))
  }

  const addTag = () => {
    const tag = currentTag.trim()
    if (tag && !formData.tags.includes(tag)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }))
      setCurrentTag('')
    }
  }

  const removeTag = (tag: string) => {
    setFormData((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title || !formData.description || !formData.start_date) {
      toast.error('Please fill in the title, description, and start date.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        image_url: formData.image_url || null,
        start_date: new Date(formData.start_date).toISOString(),
        end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
        location: formData.location || null,
        country: formData.country || null,
        is_virtual: formData.is_virtual,
        event_type: formData.event_type,
        price: formData.is_free ? null : formData.price ? Number(formData.price) : null,
        currency: formData.currency,
        max_attendees: formData.max_attendees ? Number(formData.max_attendees) : null,
        is_free: formData.is_free,
        registration_url: formData.registration_url || null,
        tags: formData.tags,
      }
      const res = await fetch(editing ? `/api/events/${existing!.id}` : '/api/events', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || 'Failed to save event')
      }
      const event = await res.json()
      toast.success(editing ? 'Changes saved' : 'Event created!')
      router.push(`/events/${event.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save event')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link
        href={editing ? '/my-listings?tab=events' : '/events'}
        className="inline-flex items-center text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)] mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        {editing ? 'Back to my listings' : 'Back to events'}
      </Link>

      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">
        {editing ? 'Edit your event' : 'Create an event'}
      </h1>
      <p className="text-[var(--clay-600)] mb-8">
        {editing
          ? 'Changes show on the event page straight away.'
          : 'Organise a meetup, workshop, or gathering for the diaspora community.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Event details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!editing && (
              <ListingWriter
                kind="event"
                context={{ location: formData.location, start_date: formData.start_date, event_type: formData.event_type }}
                onDraft={(d) =>
                  setFormData((prev) => ({ ...prev, title: prev.title || d.title, description: d.description, tags: Array.from(new Set([...prev.tags, ...d.tags])) }))
                }
              />
            )}
            <div className="space-y-2">
              <Label htmlFor="title">Event title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                required
                placeholder="e.g. Diaspora Networking Mixer"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                required
                rows={5}
                placeholder="What is this event about? Who is it for?"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event_type">Event type</Label>
                <Select
                  value={formData.event_type}
                  onValueChange={(v) => handleInputChange('event_type', v)}
                >
                  <SelectTrigger id="event_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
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
              <Label htmlFor="image_url">Image URL</Label>
              <Input
                id="image_url"
                type="url"
                value={formData.image_url}
                onChange={(e) => handleInputChange('image_url', e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="tags"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                  placeholder="Add a tag and press Enter"
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--clay-100)] text-sm text-[var(--clay-700)]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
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
            <CardTitle>Date & location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="start_date">Start date & time *</Label>
                <Input
                  id="start_date"
                  type="datetime-local"
                  value={formData.start_date}
                  onChange={(e) => handleInputChange('start_date', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_date">End date & time</Label>
                <Input
                  id="end_date"
                  type="datetime-local"
                  value={formData.end_date}
                  onChange={(e) => handleInputChange('end_date', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="Venue name and address, or 'Online'"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_virtual"
                checked={formData.is_virtual}
                onCheckedChange={(checked) => handleInputChange('is_virtual', checked === true)}
              />
              <Label htmlFor="is_virtual" className="cursor-pointer">
                This is a virtual / online event
              </Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tickets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_free"
                checked={formData.is_free}
                onCheckedChange={(checked) => handleInputChange('is_free', checked === true)}
              />
              <Label htmlFor="is_free" className="cursor-pointer">
                Free event
              </Label>
            </div>

            {!formData.is_free && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="price">Ticket price</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(v) => handleInputChange('currency', v)}
                  >
                    <SelectTrigger id="currency">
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
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="max_attendees">Max attendees</Label>
                <Input
                  id="max_attendees"
                  type="number"
                  min="1"
                  value={formData.max_attendees}
                  onChange={(e) => handleInputChange('max_attendees', e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="registration_url">
                  Booking link{!formData.is_free ? ' (required for paid events)' : ''}
                </Label>
                <Input
                  id="registration_url"
                  type="url"
                  value={formData.registration_url}
                  onChange={(e) => handleInputChange('registration_url', e.target.value)}
                  placeholder="https://..."
                  required={!formData.is_free}
                />
                {!formData.is_free && (
                  <p className="text-xs text-[var(--clay-500)]">
                    Where people buy tickets, e.g. your Eventbrite or website. Join Jamii does not
                    sell tickets yet.
                  </p>
                )}
              </div>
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
            {loading ? 'Saving...' : editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </div>
  )
}
