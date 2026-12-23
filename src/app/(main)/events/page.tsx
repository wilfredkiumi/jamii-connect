'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import EventCard from '@/components/features/EventCard'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Search,
  MapPin,
  Calendar,
  Plus,
  SlidersHorizontal,
  Video,
  
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { getUserProfile, listEvents, searchEvents } from '@/lib/api/client'
import type { EventWithOrganizer as Event, Profile } from '@/types/database'
import { PageHeader } from '@/components/layout/PageHeader'

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('all')
  const [selectedEventType, setSelectedEventType] = useState('all')
  const [selectedTimeframe, setSelectedTimeframe] = useState('upcoming')
  const [virtualOnly, setVirtualOnly] = useState(false)
  const [freeOnly, setFreeOnly] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [user, setUser] = useState<Profile | null>(null)

  useEffect(() => {
    loadUser()
    loadEvents()
  }, [])

  const loadUser = async () => {
    try {
      const { data } = await getUserProfile<Profile>()
      setUser(data)
    } catch (error) {
      console.error('Error loading user:', error)
    }
  }

  const loadEvents = async () => {
    try {
      setLoading(true)
      const { data, error } = await listEvents<Event>({ limit: 50 })

      if (error) {
        throw error
      }

      setEvents(data ?? [])
    } catch (error) {
      console.error('Error loading events:', error)
      toast.error('Failed to load events')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadEvents()
      return
    }

    try {
      setLoading(true)
      const { data, error } = await searchEvents<Event>(searchQuery)
      
      if (error) {
        throw error
      }
      
      setEvents(data ?? [])
    } catch (error) {
      console.error('Error searching events:', error)
      toast.error('Failed to search events')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery) {
        handleSearch()
      } else {
        loadEvents()
      }
    }, 500)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const countries = [
    'Kenya', 'Nigeria', 'Ghana', 'South Africa', 'Ethiopia', 'Uganda', 'Tanzania',
    'United States', 'United Kingdom', 'Canada', 'United Arab Emirates', 'Australia', 'Germany'
  ]

  const eventTypes = [
    { value: 'conference', label: 'Conference' },
    { value: 'workshop', label: 'Workshop' },
    { value: 'networking', label: 'Networking' },
    { value: 'cultural', label: 'Cultural' },
    { value: 'business', label: 'Business' },
    { value: 'social', label: 'Social' },
    { value: 'celebration', label: 'Celebration' },
  ]

  const timeframes = [
    { value: 'upcoming', label: 'Upcoming events' },
    { value: 'this-week', label: 'This Week' },
    { value: 'this-month', label: 'This Month' },
    { value: 'past', label: 'Past events' },
  ]

  const filteredEvents = events.filter(event => {
    if (searchQuery && !event.title.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !event.description.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    if (selectedCountry !== 'all' && event.country?.toLowerCase() !== selectedCountry) {
      return false
    }
    if (selectedEventType !== 'all' && event.event_type !== selectedEventType) {
      return false
    }
    if (virtualOnly && !event.is_virtual) {
      return false
    }
    if (freeOnly && !event.is_free) {
      return false
    }
    return true
  })

  const upcomingEvents = filteredEvents.filter(event => 
    new Date(event.start_date) > new Date()
  )

  const pastEvents = filteredEvents.filter(event => 
    new Date(event.start_date) <= new Date()
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-[var(--clay-200)] rounded w-1/3"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="h-96 bg-[var(--clay-200)] rounded"></div>
            <div className="lg:col-span-2 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-48 bg-[var(--clay-200)] rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <PageHeader
        tone="gold"
        title="Events"
        description="Food nights, watch parties, workshops and meetups from the African and Caribbean diaspora."
        facts={
          events.length > 0
            ? [
                `${events.length} listed`,
                `${events.filter((e) => e.is_free).length} free`,
                `${events.filter((e) => e.is_virtual).length} online`,
              ]
            : []
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <Card className="sticky top-24 border-transparent bg-[var(--sand)] [&_[data-slot=input]]:bg-white [&_[data-slot=select-trigger]]:bg-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Filters</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className={`space-y-6 ${showFilters ? 'block' : 'hidden lg:block'}`}>
              {/* Search */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Event name or description"
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Location</label>
                <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                  <SelectTrigger className="w-full">
                    <MapPin className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="All locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All locations</SelectItem>
                    <SelectItem value="virtual">Virtual only</SelectItem>
                    {countries.map((country) => (
                      <SelectItem key={country} value={country.toLowerCase()}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Event type */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Event type</label>
                <Select value={selectedEventType} onValueChange={setSelectedEventType}>
                  <SelectTrigger className="w-full">
                    <Calendar className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    {eventTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Timeframe */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Timeframe</label>
                <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeframes.map((timeframe) => (
                      <SelectItem key={timeframe.value} value={timeframe.value}>
                        {timeframe.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Virtual only */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="virtual-only"
                  checked={virtualOnly}
                  onCheckedChange={(checked) => setVirtualOnly(checked === true)}
                />
                <label htmlFor="virtual-only" className="text-sm font-medium flex items-center">
                  <Video className="h-4 w-4 mr-1" />
                  Virtual events only
                </label>
              </div>

              {/* Free only */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="free-only"
                  checked={freeOnly}
                  onCheckedChange={(checked) => setFreeOnly(checked === true)}
                />
                <label htmlFor="free-only" className="text-sm font-medium">
                  Free events only
                </label>
              </div>

              {/* Create event Button */}
              <Button asChild className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white">
                <Link href="/events/create">
                  <Plus className="h-4 w-4 mr-2" />
                  Create event
                </Link>
              </Button>
              {user && (
                <Button asChild variant="outline" className="w-full">
                  <Link href="/my-listings?tab=events">Manage my events</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Events List */}
        <div className="lg:col-span-3">
          <Tabs value={selectedTimeframe} onValueChange={setSelectedTimeframe} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upcoming">Upcoming events</TabsTrigger>
              <TabsTrigger value="past">Past events</TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    {upcomingEvents.length} upcoming
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Soonest first
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {upcomingEvents.length > 0 ? (
                  upcomingEvents.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-foreground mb-2">
                        No upcoming events found
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        Try adjusting your filters or check back later for new events
                      </p>
                      <Button variant="outline" onClick={() => {
                        setSearchQuery('')
                        setSelectedCountry('all')
                        setSelectedEventType('all')
                        setVirtualOnly(false)
                        setFreeOnly(false)
                      }}>
                        Clear filters
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="past" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    {pastEvents.length} past
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    See what you missed and get inspired for future events
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {pastEvents.length > 0 ? (
                  pastEvents.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-foreground mb-2">
                        No past events found
                      </h3>
                      <p className="text-muted-foreground">
                        Past events will appear here once they&apos;ve concluded
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
