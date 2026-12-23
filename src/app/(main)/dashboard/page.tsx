'use client'

import { surfaces } from '@/lib/surfaces'
import { PageHeader } from '@/components/layout/PageHeader'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import PostCard from '@/components/features/PostCard'
import JobCard from '@/components/features/JobCard'
import EventCard from '@/components/features/EventCard'
import InviteCard from '@/components/features/InviteCard'
import TrustCard from '@/components/features/TrustCard'
import RecommendationsCard from '@/components/features/RecommendationsCard'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Briefcase,
  Calendar,
  MapPin,
  Search,
  Filter,
  Plus,
  MessageCircle,
  Heart,
  Share2,
  Bookmark,
  Star,
  Clock,
  LayoutList,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { getUserProfile, getDashboardStats, listPosts, listJobs, listEvents } from '@/lib/api/client'
import type { Profile, PostWithAuthor, Job, EventWithOrganizer } from '@/types/database'

interface DashboardStats {
  totalMembers: number
  countries: number
  activeJobs: number
  upcomingEvents: number
  connections: number
}

interface User {
  id: string
  firstName: string
  lastName: string
  location?: string
  verified?: boolean
  isNew?: boolean
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalMembers: 0,
    countries: 0,
    activeJobs: 0,
    upcomingEvents: 0,
    connections: 0,
  })
  const [posts, setPosts] = useState<PostWithAuthor[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [events, setEvents] = useState<EventWithOrganizer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState('all')

  useEffect(() => {
    loadDashboardData()
    loadUser()
  }, [])

  const loadUser = async () => {
    const { data: profile, error } = await getUserProfile<Profile>()
    if (error || !profile) {
      if (error) console.error('Error loading user:', error)
      return
    }
    const [firstName = '', ...rest] = (profile.full_name ?? '').split(' ')
    setUser({
      id: profile.id,
      firstName,
      lastName: rest.join(' '),
      location: profile.location ?? undefined,
      verified: profile.is_verified,
      // Joined in the last day: greet them as new rather than "welcome back".
      isNew: Date.now() - new Date(profile.created_at).getTime() < 24 * 60 * 60 * 1000,
    })
  }

  const loadDashboardData = async () => {
    try {
      setLoading(true)

      const [postsResult, jobsResult, eventsResult, statsResult] = await Promise.all([
        listPosts<PostWithAuthor>({ limit: 10 }),
        listJobs<Job>({ limit: 4 }),
        listEvents<EventWithOrganizer>({ limit: 4 }),
        getDashboardStats<DashboardStats>(),
      ])

      setPosts(postsResult.data ?? [])
      setJobs(jobsResult.data ?? [])
      setEvents(eventsResult.data ?? [])
      if (statsResult.data) setStats(statsResult.data)
    } catch (error) {
      console.error('Error loading dashboard:', error)
      toast.error('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  const countries = [
    'United Kingdom', 'United States', 'Nigeria', 'Kenya', 'Ghana', 'South Africa',
    'Ethiopia', 'Uganda', 'Tanzania', 'Somalia', 'Zimbabwe', 'Sierra Leone',
    'Canada', 'Australia', 'Germany', 'France', 'Netherlands', 'Sweden'
  ]

  const categories = [
    'Technology', 'Business', 'Culture', 'Education', 'Healthcare',
    'Finance', 'Arts', 'Sports', 'Community', 'Career'
  ]

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded"></div>
            ))}
          </div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      <PageHeader title={user?.isNew && user.firstName ? `Karibu, ${user.firstName}` : 'Your community'}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            {
              label: 'Members',
              value: stats.totalMembers,
              note: stats.countries > 1 ? `In ${stats.countries} countries` : null,
              href: '/connections',
              surface: surfaces.sand,
            },
            { label: 'Open jobs', value: stats.activeJobs, note: null, href: '/jobs', surface: surfaces.terracotta },
            { label: 'Upcoming events', value: stats.upcomingEvents, note: null, href: '/events', surface: surfaces.gold },
            {
              label: 'Your connections',
              value: stats.connections,
              note: stats.connections === 0 ? 'Find people' : null,
              href: '/connections',
              surface: surfaces.forest,
            },
          ].map((s) => (
            <Link key={s.label} href={s.href} className={`group rounded-xl p-5 ${s.surface}`}>
              <p className="text-sm underline-offset-4 group-hover:underline">{s.label}</p>
              <p className="mt-2 text-3xl font-medium tabular-nums">
                {s.value.toLocaleString('en-GB')}
              </p>
              {s.note && <p className="mt-1 text-sm">{s.note}</p>}
            </Link>
          ))}
        </div>
      </PageHeader>

      {/* New members: what unlocks posting and listings */}
      <TrustCard />

      {/* AI-picked people, events, conversations and jobs */}
      <RecommendationsCard />

      {/* Invite friends */}
      <InviteCard />

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/posts/new"><Plus />Share your story</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/jobs"><Briefcase />Find a job</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/events"><Calendar />Find an event</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/my-listings"><LayoutList />My listings</Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <div className="flex flex-col md:flex-row gap-4 flex-1">
          <div className="relative flex-1 md:max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search"
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <Select value={selectedCountry} onValueChange={setSelectedCountry}>
            <SelectTrigger className="w-full md:w-48">
              <MapPin className="h-4 w-4 mr-2" />
              <SelectValue placeholder="All countries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              {countries.map((country) => (
                <SelectItem key={country} value={country.toLowerCase()}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full md:w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category.toLowerCase()}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="feed" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="feed" className="flex items-center space-x-2">
            <MessageCircle className="h-4 w-4" />
            <span>Feed</span>
          </TabsTrigger>
          <TabsTrigger value="jobs" className="flex items-center space-x-2">
            <Briefcase className="h-4 w-4" />
            <span>Jobs</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="flex items-center space-x-2">
            <Calendar className="h-4 w-4" />
            <span>Events</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="feed" className="space-y-6">
          <div className="space-y-6">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          <div className="text-center">
            <Button variant="outline" asChild>
              <Link href="/posts">View all posts</Link>
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
          <div className="text-center">
            <Button variant="outline" asChild>
              <Link href="/jobs">Browse all jobs</Link>
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="events" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <div className="text-center">
            <Button variant="outline" asChild>
              <Link href="/events">View all events</Link>
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}