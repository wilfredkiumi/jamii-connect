'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { RemoteImage } from '@/components/ui/remote-image'
import Link from 'next/link'
import { format, formatDistanceToNow, isAfter, isBefore } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  MapPin,
  Clock,
  Calendar,
  Users,
  Share2,
  Bookmark,
  ArrowLeft,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSaved } from '@/lib/saved-items'
import { OwnerBar } from '@/components/features/listings/OwnerBar'
import { loadViewer, useViewer } from '@/hooks/use-viewer'
import type { EventWithOrganizer as Event } from '@/types/database'
import { getEvent, createCheckoutSession, attendEvent, leaveEvent } from '@/lib/api/client'
import { PAID_TICKETS_ENABLED } from '@/lib/features'

const organizerName = (e: Event) => e.organizer.full_name ?? 'Community member'

/** `children` is the server-rendered summary, shown until the live listing has loaded. */
export default function EventDetail({ children }: { children?: React.ReactNode }) {
  const params = useParams()
  const [isBookmarked, toggleSaved] = useSaved('event', String(params.id ?? ''))
  const router = useRouter()
  const viewer = useViewer()
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAttending, setIsAttending] = useState(false)
  const [attendeesCount, setAttendeesCount] = useState(0)
  
  // const supabase = createClient()

  useEffect(() => {
    if (params.id) {
      loadEvent(params.id as string)
    }
  }, [params.id])

  // Show confirmation toast when returning from Stripe checkout
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get('checkout')
    if (status === 'paid') {
      toast.success('Payment received! Your ticket is confirmed — check your email.')
    } else if (status === 'cancelled') {
      toast.info('Checkout cancelled.')
    }
    if (status) {
      // Clean the query param without reloading
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  const loadEvent = async (eventId: string) => {
    try {
      setLoading(true)
      const { data, error } = await getEvent<Event>(eventId)

      if (error || !data) {
        throw error ?? new Error('Event not found')
      }

      setEvent(data)
      setAttendeesCount(data.current_attendees)
      setIsAttending(data.is_attending)
    } catch (error) {
      console.error('Error loading event:', error)
      toast.error('Failed to load event details')
      setEvent(null)
    } finally {
      setLoading(false)
    }
  }

  const handleBookmark = () => {
    const saved = toggleSaved()
    toast.success(saved ? 'Saved on this device' : 'Removed from saved')
  }

  const [rsvpBusy, setRsvpBusy] = useState(false)

  const handleRSVP = async () => {
    if (!event || rsvpBusy) return
    // The viewer may still be loading if RSVP is pressed straight away, so wait for it.
    const member = viewer ?? (await loadViewer())
    if (!member) {
      router.push(`/signup?callbackUrl=${encodeURIComponent(`/events/${event.id}`)}`)
      return
    }
    setRsvpBusy(true)
    const { data, error } = isAttending ? await leaveEvent(event.id) : await attendEvent(event.id)
    setRsvpBusy(false)
    if (error || !data) {
      toast.error(error?.message ?? 'Failed to update RSVP')
      return
    }
    setIsAttending(data.attending)
    setAttendeesCount(data.current_attendees)
    toast.success(data.attending ? 'RSVP confirmed! See you there!' : 'RSVP cancelled')
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: event?.title,
          text: `Check out this event: ${event?.title}`,
          url: window.location.href,
        })
      } else {
        await navigator.clipboard.writeText(window.location.href)
        toast.success('Link copied to clipboard')
      }
    } catch {
      toast.error('Failed to share event')
    }
  }

  const handleRegister = () => {
    if (event?.registration_url) {
      window.open(event.registration_url, '_blank')
    } else {
      handleRSVP()
    }
  }

  const handleBuyTickets = async () => {
    if (!event) return
    try {
      const { data, error } = await createCheckoutSession({
        product_type: 'event_ticket',
        reference_id: event.id,
        quantity: 1,
      })
      if (error || !data?.url) {
        throw error ?? new Error('Failed to start checkout')
      }
      window.location.href = data.url
    } catch (err) {
      console.error('Checkout error:', err)
      toast.error('Could not start checkout. Please try again.')
    }
  }

  const formatPrice = () => {
    if (event?.is_free) return 'Free'
    if (!event?.price) return 'Price TBA'
    
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: event.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(event.price)
  }

  const getEventStatus = () => {
    if (!event) return { status: 'unknown', color: 'bg-[var(--clay-100)] text-[var(--clay-800)]' }
    
    const now = new Date()
    const startDate = new Date(event.start_date)
    const endDate = event.end_date ? new Date(event.end_date) : startDate

    if (isBefore(now, startDate)) {
      return { status: 'upcoming', color: 'bg-green-100 text-green-800' }
    } else if (isAfter(now, endDate)) {
      return { status: 'past', color: 'bg-[var(--clay-100)] text-[var(--clay-800)]' }
    } else {
      return { status: 'ongoing', color: 'bg-red-100 text-red-800' }
    }
  }

  const getEventTypeColor = (type: string) => {
    const colors = {
      'conference': 'bg-blue-100 text-blue-800',
      'workshop': 'bg-green-100 text-green-800',
      'networking': 'bg-purple-100 text-purple-800',
      'cultural': 'bg-orange-100 text-orange-800',
      'business': 'bg-indigo-100 text-indigo-800',
      'social': 'bg-pink-100 text-pink-800',
    }
    return colors[type as keyof typeof colors] || 'bg-[var(--clay-100)] text-[var(--clay-800)]'
  }

  const getCountryFlag = (country: string) => {
    const countryFlags: { [key: string]: string } = {
      'Nigeria': '🇳🇬', 'Ghana': '🇬🇭', 'Kenya': '🇰🇪', 'South Africa': '🇿🇦',
      'Ethiopia': '🇪🇹', 'Jamaica': '🇯🇲', 'Trinidad and Tobago': '🇹🇹',
      'Barbados': '🇧🇧', 'Haiti': '🇭🇹', 'United States': '🇺🇸',
      'United Kingdom': '🇬🇧', 'Canada': '🇨🇦', 'France': '🇫🇷', 'Germany': '🇩🇪',
    }
    return countryFlags[country] || '🌍'
  }

  if (loading && children) return children

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-[var(--clay-200)] rounded w-1/3"></div>
          <div className="h-96 bg-[var(--clay-200)] rounded"></div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-display text-2xl font-bold text-[var(--clay)] mb-4">Event not found</h1>
        <p className="text-[var(--clay-500)] mb-6">The event you&apos;re looking for doesn&apos;t exist or has been removed.</p>
        <Button asChild>
          <Link href="/events">Browse All Events</Link>
        </Button>
      </div>
    )
  }

  const eventStatus = getEventStatus()
  const isEventFull = event.max_attendees && attendeesCount >= event.max_attendees
  const canRSVP = eventStatus.status === 'upcoming' && (!isEventFull || isAttending)

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Events
      </Button>

      {viewer && viewer.id === event.created_by && (
        <OwnerBar
          kind="event"
          id={event.id}
          title={event.title}
          featuredUntil={event.featured_until}
          startsAt={event.start_date}
          blockedReason={
            new Date(event.start_date).getTime() - Date.now() < 86_400_000
              ? 'Too late to promote: the event starts within a day'
              : null
          }
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Header */}
          <Card>
            {event.image_url && (
              <div className="relative w-full h-64 overflow-hidden rounded-t-lg">
                <RemoteImage
                  src={event.image_url}
                  alt={event.title}
                />
                <div className="absolute top-4 left-4">
                  <Badge className={eventStatus.color}>
                    {eventStatus.status.toUpperCase()}
                  </Badge>
                </div>
                <div className="absolute top-4 right-4">
                  <Badge className={event.is_free ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
                    {formatPrice()}
                  </Badge>
                </div>
              </div>
            )}
            <CardHeader>
              <div className="space-y-4">
                <h1 className="text-display text-3xl font-bold text-[var(--clay)]">{event.title}</h1>
                
                <div className="flex flex-wrap gap-2">
                  <Badge className={getEventTypeColor(event.event_type)}>
                    {event.event_type.toUpperCase()}
                  </Badge>
                  {event.is_virtual && (
                    <Badge variant="outline" className="flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      Virtual
                    </Badge>
                  )}
                </div>

                <div className="space-y-2 text-[var(--clay-500)]">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5" />
                    <span className="font-medium">
                      {format(new Date(event.start_date), 'EEEE d MMMM yyyy')}
                      {event.end_date && format(new Date(event.end_date), 'd MMMM yyyy') !== format(new Date(event.start_date), 'd MMMM yyyy') && 
                        ` - ${format(new Date(event.end_date), 'EEEE d MMMM yyyy')}`
                      }
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Clock className="h-5 w-5" />
                    <span>{format(new Date(event.start_date), 'HH:mm')}</span>
                    {event.end_date && (
                      <span>- {format(new Date(event.end_date), 'HH:mm')}</span>
                    )}
                  </div>

                  {!event.is_virtual && event.location && (
                    <div className="flex items-center space-x-2">
                      {event.country && <span>{getCountryFlag(event.country)}</span>}
                      <MapPin className="h-5 w-5" />
                      <span>{event.location}{event.country && `, ${event.country}`}</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5" />
                    <span>
                      {attendeesCount} attending
                      {event.max_attendees && ` • ${event.max_attendees - attendeesCount} spots left`}
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Event Description */}
          <Card>
            <CardHeader>
              <CardTitle>About This Event</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-neutral max-w-none">
                {event.description.split('\n').map((paragraph, index) => (
                  <p key={index} className="mb-4 text-[var(--clay-600)] whitespace-pre-wrap">
                    {paragraph}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          {event.tags.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Topics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag, index) => (
                    <Link
                      key={index}
                      href={`/events?tag=${encodeURIComponent(tag)}`}
                      className="inline-block px-3 py-1 bg-[var(--clay-100)] hover:bg-[var(--clay-200)] text-[var(--clay-600)] text-sm rounded-full transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* RSVP Card */}
          <Card>
            <CardHeader>
              <CardTitle>Join This Event</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-[var(--terracotta)] mb-1">
                  {formatPrice()}
                </div>
                {!event.is_free && (
                  <p className="text-sm text-[var(--clay-500)]">per person</p>
                )}
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--clay-500)]">Date:</span>
                  <span className="font-medium">{format(new Date(event.start_date), 'd MMM yyyy')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--clay-500)]">Time:</span>
                  <span className="font-medium">{format(new Date(event.start_date), 'HH:mm')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--clay-500)]">Attendees:</span>
                  <span className="font-medium">{attendeesCount}</span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                {canRSVP ? (
                  event.is_free ? (
                    <Button
                      onClick={handleRegister}
                      disabled={rsvpBusy}
                      className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                    >
                      {event.registration_url ? 'Register Now' : (isAttending ? 'Going' : 'RSVP')}
                    </Button>
                  ) : PAID_TICKETS_ENABLED ? (
                    <Button
                      onClick={handleBuyTickets}
                      className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                    >
                      Buy Tickets — {formatPrice()}
                    </Button>
                  ) : event.registration_url ? (
                    <>
                      <Button
                        onClick={() => window.open(event.registration_url!, '_blank', 'noopener')}
                        className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                      >
                        Book with organiser — {formatPrice()}
                      </Button>
                      <p className="text-xs text-[var(--clay-500)]">
                        Tickets are sold by the organiser on their own site, not by Join Jamii.
                      </p>
                    </>
                  ) : (
                    <Button disabled className="w-full">
                      Booking details coming soon
                    </Button>
                  )
                ) : (
                  <Button disabled className="w-full">
                    {isEventFull ? 'Event Full' : eventStatus.status === 'past' ? 'Event Ended' : 'Event Ongoing'}
                  </Button>
                )}

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBookmark}
                    className="flex-1"
                  >
                    <Bookmark className={`h-4 w-4 mr-2 ${isBookmarked ? 'fill-current' : ''}`} />
                    {isBookmarked ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShare}
                    className="flex-1"
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Organizer */}
          <Card>
            <CardHeader>
              <CardTitle>Organized by</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={event.organizer.avatar_url ?? undefined} alt={organizerName(event)} />
                  <AvatarFallback>
                    {organizerName(event).split(' ').map((n: string) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-medium text-[var(--clay)]">{organizerName(event)}</h3>
                  {event.organizer.profession && (
                    <p className="text-sm text-[var(--clay-500)]">{event.organizer.profession}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Details */}
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--clay-500)]">Event Type:</span>
                <span className="font-medium capitalize">{event.event_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--clay-500)]">Format:</span>
                <span className="font-medium">{event.is_virtual ? 'Virtual' : 'In-Person'}</span>
              </div>
              {event.max_attendees && (
                <div className="flex justify-between">
                  <span className="text-[var(--clay-500)]">Capacity:</span>
                  <span className="font-medium">{event.max_attendees} people</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--clay-500)]">Created:</span>
                <span className="font-medium">
                  {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
