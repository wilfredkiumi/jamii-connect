'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RemoteImage } from '@/components/ui/remote-image'
import { format, isAfter, isBefore } from 'date-fns'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Calendar,
  Clock,
  MapPin,
  Users,

  Bookmark,
  ExternalLink,
  Share2,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSaved } from '@/lib/saved-items'
import { TrendingUp } from 'lucide-react'
import { isFeaturedNow } from '@/lib/promotions'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import type { EventWithOrganizer as Event } from '@/types/database'
import BusinessBadge from '@/components/features/BusinessBadge'

interface EventCardProps {
  event: Event
  /** Per-viewer UI state; there is no bookmarks table backing this yet. */
  bookmarked?: boolean
  onBookmark?: (eventId: string) => void
  onRSVP?: (eventId: string) => void
  onShare?: (eventId: string) => void
}

export default function EventCard({ event, onBookmark, onRSVP, onShare }: EventCardProps) {
  const [isBookmarked, toggleSaved] = useSaved('event', event.id)
  const [removed, setRemoved] = useState(false)
  const [isAttending, setIsAttending] = useState(event.is_attending)

  // full_name is nullable; fall back rather than letting `.split()` throw.
  const organizerName = event.organizer.full_name ?? 'Community member'
  const [attendeesCount, setAttendeesCount] = useState(event.current_attendees)

  const handleBookmark = () => {
    const saved = toggleSaved()
    toast.success(saved ? 'Saved on this device' : 'Removed from saved')
    onBookmark?.(event.id)
  }

  const handleRSVP = async () => {
    try {
      setIsAttending(!isAttending)
      setAttendeesCount(isAttending ? attendeesCount - 1 : attendeesCount + 1)
      onRSVP?.(event.id)
      toast.success(isAttending ? 'RSVP cancelled' : 'RSVP confirmed')
    } catch {
      setIsAttending(isAttending)
      setAttendeesCount(attendeesCount)
      toast.error('Failed to update RSVP')
    }
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: event.title,
          text: event.description.substring(0, 100) + '...',
          url: `${window.location.origin}/events/${event.id}`,
        })
      } else {
        await navigator.clipboard.writeText(`${window.location.origin}/events/${event.id}`)
        toast.success('Link copied to clipboard')
      }
      onShare?.(event.id)
    } catch {
      toast.error('Failed to share event')
    }
  }

  const getEventTypeColor = (type: string) => {
    const colors = {
      'conference': 'bg-[var(--indigo)]/10 text-[var(--indigo)]',
      'workshop': 'bg-[var(--forest)]/10 text-[var(--forest)]',
      'networking': 'bg-[var(--terracotta)]/10 text-[var(--terracotta)]',
      'cultural': 'bg-[var(--gold)]/10 text-[var(--gold)]',
      'business': 'bg-[var(--clay-800)]/10 text-[var(--clay-800)]',
      'social': 'bg-[var(--terracotta-light)]/10 text-[var(--terracotta)]',
    }
    return colors[type as keyof typeof colors] || 'bg-[var(--clay-100)] text-[var(--clay-600)]'
  }

  const formatPrice = () => {
    if (event.is_free) return 'Free'
    if (!event.price) return 'Price TBA'
    
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: event.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(event.price)
  }

  const getEventStatus = () => {
    const now = new Date()
    const startDate = new Date(event.start_date)
    const endDate = event.end_date ? new Date(event.end_date) : startDate

    if (isBefore(now, startDate)) {
      return { status: 'upcoming', color: 'bg-[var(--forest)]/10 text-[var(--forest)]' }
    } else if (isAfter(now, endDate)) {
      return { status: 'past', color: 'bg-[var(--clay-100)] text-[var(--clay-600)]' }
    } else {
      return { status: 'ongoing', color: 'bg-[var(--terracotta)]/10 text-[var(--terracotta)]' }
    }
  }

  const getCountryFlag = (country: string) => {
    const countryFlags: { [key: string]: string } = {
      'Nigeria': '🇳🇬',
      'Ghana': '🇬🇭',
      'Kenya': '🇰🇪',
      'South Africa': '🇿🇦',
      'Ethiopia': '🇪🇹',
      'Jamaica': '🇯🇲',
      'Trinidad and Tobago': '🇹🇹',
      'Barbados': '🇧🇧',
      'Haiti': '🇭🇹',
      'United States': '🇺🇸',
      'United Kingdom': '🇬🇧',
      'Canada': '🇨🇦',
      'France': '🇫🇷',
      'Germany': '🇩🇪',
    }
    return countryFlags[country] || '🌍'
  }

  const eventStatus = getEventStatus()
  const isEventFull = event.max_attendees && attendeesCount >= event.max_attendees
  const canRSVP = eventStatus.status === 'upcoming' && !isEventFull

  if (removed) return null

  return (
    <Card className="w-full border border-[var(--clay-200)] hover:border-[var(--clay-300)] transition-all hover:shadow-md">
      {event.image_url && (
        <div className="relative w-full h-48 overflow-hidden rounded-t-lg">
          <RemoteImage
            src={event.image_url}
            alt={event.title}
          />
          <div className="absolute top-3 left-3">
            <Badge className={eventStatus.color}>
              {eventStatus.status.toUpperCase()}
            </Badge>
          </div>
          <div className="absolute top-3 right-3">
            <Badge className={event.is_free ? 'bg-[var(--forest)]/10 text-[var(--forest)]' : 'bg-[var(--indigo)]/10 text-[var(--indigo)]'}>
              {formatPrice()}
            </Badge>
          </div>
        </div>
      )}

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <Link href={`/events/${event.id}`} className="hover:underline">
              <h3 className="font-semibold text-[var(--clay)] text-lg leading-tight">{event.title}</h3>
            </Link>
            <div className="flex items-center space-x-2 mt-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={event.organizer.avatar_url ?? undefined} alt={organizerName} />
                <AvatarFallback className="text-xs">
                  {organizerName.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-[var(--clay-600)] text-sm">
                by {organizerName} <BusinessBadge accountType={event.organizer.account_type} />
                {event.organizer.profession && ` • ${event.organizer.profession}`}
              </span>
            </div>
          </div>
          
          <ContentActionsMenu type="event" id={event.id} ownerId={event.created_by} onDeleted={() => setRemoved(true)}>
              <DropdownMenuItem asChild>
                <Link href={`/events/${event.id}`}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  View Details
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleShare}>
                <Share2 className="h-4 w-4 mr-2" />
                Share Event
              </DropdownMenuItem>
          </ContentActionsMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {isFeaturedNow(event.featured_until) && (
              <Badge className="bg-[var(--terracotta)] text-white flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Featured
              </Badge>
            )}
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

          <p className="text-[var(--clay-600)] text-sm line-clamp-2">{event.description}</p>

          <div className="space-y-2 text-sm text-[var(--clay-500)]">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>
                {format(new Date(event.start_date), 'd MMM yyyy')}
                {event.end_date && format(new Date(event.end_date), 'd MMM yyyy') !== format(new Date(event.start_date), 'd MMM yyyy') && 
                  ` - ${format(new Date(event.end_date), 'd MMM yyyy')}`
                }
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4" />
              <span>{format(new Date(event.start_date), 'HH:mm')}</span>
            </div>

            {!event.is_virtual && event.location && (
              <div className="flex items-center space-x-2">
                {event.country && <span>{getCountryFlag(event.country)}</span>}
                <MapPin className="h-4 w-4" />
                <span>{event.location}{event.country && `, ${event.country}`}</span>
              </div>
            )}

            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>
                {attendeesCount} attending
                {event.max_attendees && ` • ${event.max_attendees - attendeesCount} spots left`}
              </span>
            </div>
          </div>

          {event.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {event.tags.slice(0, 3).map((tag, index) => (
                <Link
                  key={index}
                  href={`/events?tag=${encodeURIComponent(tag)}`}
                  className="inline-block px-2 py-1 bg-[var(--clay-100)] hover:bg-[var(--clay-200)] text-[var(--clay-500)] text-xs rounded-full transition-colors"
                >
                  #{tag}
                </Link>
              ))}
              {event.tags.length > 3 && (
                <span className="inline-block px-2 py-1 bg-[var(--clay-100)] text-[var(--clay-500)] text-xs rounded-full">
                  +{event.tags.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t border-[var(--clay-100)]">
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBookmark}
            className={`flex items-center space-x-2 ${
              isBookmarked ? 'text-[var(--terracotta)]' : 'text-[var(--clay-500)] hover:text-[var(--terracotta)]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            <span>Save</span>
          </Button>

          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/events/${event.id}`}>View Details</Link>
            </Button>

            {canRSVP ? (
              event.is_free ? (
                <Button
                  size="sm"
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                  onClick={handleRSVP}
                >
                  {isAttending ? 'Going' : 'RSVP'}
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                  asChild
                >
                  <Link href={`/events/${event.id}?buy=1`}>Buy Tickets</Link>
                </Button>
              )
            ) : (
              <Button size="sm" disabled>
                {isEventFull ? 'Event Full' : eventStatus.status === 'past' ? 'Event Ended' : 'Ongoing'}
              </Button>
            )}
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
