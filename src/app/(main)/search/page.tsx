'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Search,
  MapPin,
  Briefcase,
  Calendar,
  Users,
  Building2,
  Star,
  Clock,
  Filter,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import JobCard from '@/components/features/JobCard'
import EventCard from '@/components/features/EventCard'
import PostCard from '@/components/features/PostCard'
import type { EventWithOrganizer, Job, PostWithAuthor, ServiceWithProvider } from '@/types/database'
import type { PublicProfile } from '@/lib/db/profiles'
import { useViewer } from '@/hooks/use-viewer'
import { CountryFlag, CountryList } from '@/components/ui/country-flag'

/** Where each result type is viewed. Services have no detail page yet. */
function resultHref(result: SearchResult): string {
  switch (result.type) {
    case 'job': return `/jobs/${result.id}`
    case 'event': return `/events/${result.id}`
    case 'post': return `/posts/${result.id}`
    case 'service': return `/services?q=${encodeURIComponent(result.title)}`
    case 'user': return `/profile/${result.id}`
  }
}

interface SearchResult {
  id: string
  type: 'user' | 'job' | 'event' | 'post' | 'service'
  title: string
  description?: string
  location?: string
  country?: string
  /** People only: countries of origin, so the country filter matches them too. */
  heritage?: string[]
  image?: string
  author?: {
    name: string
    avatar: string
  }
  /** Type-specific extras rendered beside a result; varies by result kind. */
  metadata?: {
    profession?: string
    company?: string
    verified?: boolean
    isYou?: boolean
    salary?: string
    type?: string
    remote?: boolean
    date?: string
    location?: string
    attendees?: number
    rating?: number
    price?: string
    category?: string
    likes?: number
    comments?: number
    shares?: number
    createdAt?: string
  }
}

function personResult(p: PublicProfile): SearchResult {
  return {
    id: p.id,
    type: 'user',
    title: p.full_name || p.username || 'Member',
    description: [p.profession, p.company].filter(Boolean).join(' at ') || p.bio || undefined,
    location: p.location ?? p.country ?? undefined,
    country: p.country ?? undefined,
    heritage: p.heritage_countries ?? [],
    image: p.avatar_url ?? undefined,
    metadata: { verified: p.is_verified },
  }
}

function SearchPageContent() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedType, setSelectedType] = useState('all')
  const [selectedCountry, setSelectedCountry] = useState('all')

  const viewer = useViewer()
  // With no search yet, list the newest public members so the page is never empty.
  const [members, setMembers] = useState<SearchResult[]>([])
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery)
    } else {
      fetch('/api/profiles?limit=24')
        .then((r) => (r.ok ? r.json() : []))
        .then((people: PublicProfile[]) => setMembers(people.map(personResult)))
        .catch(() => setMembers([]))
    }
  }, [initialQuery])

  const performSearch = async (query: string) => {
    if (!query.trim()) return

    try {
      setSearched(true)
      setLoading(true)
      
      const q = encodeURIComponent(query.trim())
      const get = async <T,>(url: string): Promise<T[]> => {
        const res = await fetch(url)
        if (!res.ok) return []
        return res.json()
      }
      const [people, jobs, events, services, posts] = await Promise.all([
        get<PublicProfile>(`/api/profiles?q=${q}&limit=10`),
        get<Job>(`/api/jobs?q=${q}&limit=10`),
        get<EventWithOrganizer>(`/api/events?q=${q}&limit=10`),
        get<ServiceWithProvider>(`/api/services?q=${q}&limit=10`),
        get<PostWithAuthor>(`/api/posts?q=${q}&limit=10`),
      ])

      const mapped: SearchResult[] = [
        ...people.map(personResult),
        ...jobs.map((j): SearchResult => ({
          id: j.id,
          type: 'job',
          title: j.title,
          description: j.description,
          location: j.location,
          country: j.country,
          author: { name: j.company, avatar: j.company_logo ?? '' },
        })),
        ...events.map((e): SearchResult => ({
          id: e.id,
          type: 'event',
          title: e.title,
          description: e.description,
          location: e.location ?? undefined,
          country: e.country ?? undefined,
          image: e.image_url ?? undefined,
          metadata: { date: e.start_date },
        })),
        ...services.map((sv): SearchResult => ({
          id: sv.id,
          type: 'service',
          title: sv.service_name,
          description: sv.description,
          location: sv.location ?? undefined,
          country: sv.country ?? undefined,
          metadata: { category: sv.category, verified: sv.is_verified },
        })),
        ...posts.map((po): SearchResult => ({
          id: po.id,
          type: 'post',
          title: po.content.length > 80 ? po.content.slice(0, 80) + '…' : po.content,
          description: po.content.length > 80 ? po.content : undefined,
          country: po.author.country ?? undefined,
          author: { name: po.author.full_name ?? 'Member', avatar: po.author.avatar_url ?? '' },
        })),
      ]
      setResults(mapped)
    } catch (error) {
      console.error('Error searching:', error)
      toast.error('Failed to search')
    } finally {
      setLoading(false)
    }
  }

  const browsing = !searched && members.length > 0
  const filteredResults = (browsing ? members : results).filter(result => {
    if (selectedType !== 'all' && result.type !== selectedType) return false
    if (
      selectedCountry !== 'all' &&
      result.country?.toLowerCase() !== selectedCountry &&
      !result.heritage?.some((c) => c.toLowerCase() === selectedCountry)
    ) return false
    return true
  }).map((result) => (result.type === 'user' && result.id === viewer?.id
    ? { ...result, metadata: { ...result.metadata, isYou: true } }
    : result))

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'user': return <Users className="h-4 w-4" />
      case 'job': return <Briefcase className="h-4 w-4" />
      case 'event': return <Calendar className="h-4 w-4" />
      case 'service': return <Star className="h-4 w-4" />
      case 'post': return <Users className="h-4 w-4" />
      default: return <Search className="h-4 w-4" />
    }
  }


  const ResultCard = ({ result }: { result: SearchResult }) => (
    <Card className="transition-colors hover:border-[var(--clay-300)]">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          {result.image ? (
            <img src={result.image} alt="" className="w-12 h-12 rounded-lg object-cover" />
          ) : result.author?.avatar ? (
            <Avatar className="h-12 w-12">
              <AvatarImage src={result.author.avatar} alt={result.author.name} />
              <AvatarFallback>{result.author.name[0]}</AvatarFallback>
            </Avatar>
          ) : (
            <div className="w-12 h-12 rounded-lg bg-[var(--terracotta)]/10 flex items-center justify-center">
              {getTypeIcon(result.type)}
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <Badge variant="secondary" className="text-xs">
                {result.type.charAt(0).toUpperCase() + result.type.slice(1)}
              </Badge>
              {result.metadata?.verified && (
                <Badge variant="secondary" className="bg-[var(--terracotta)]/10 text-[var(--terracotta)] border-[var(--terracotta)]/20 text-xs">
                  Verified
                </Badge>
              )}
            </div>
            
            <h3 className="font-semibold text-foreground mb-1 line-clamp-1">
              {result.title}
              {result.metadata?.isYou && <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>}
            </h3>
            {result.heritage && result.heritage.length > 0 && (
              <p className="text-xs text-muted-foreground mb-1">
                From <CountryList countries={result.heritage} />
              </p>
            )}
            
            {result.description && (
              <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                {result.description}
              </p>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                {result.location && (
                  <div className="flex items-center space-x-1">
                    <CountryFlag country={result.country} />
                    <MapPin className="h-3 w-3" />
                    <span>{result.location}</span>
                  </div>
                )}
                
                {result.author && (
                  <span>by {result.author.name}</span>
                )}
                
                {result.metadata?.date && (
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(result.metadata.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
              
              <Link href={resultHref(result)}>
                <Button size="sm" variant="ghost" className="text-[var(--terracotta)] hover:text-[var(--terracotta-dark)]">
                  View
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      {/* Header */}
      <div className="text-center space-y-4 mb-8">
        <h1 className="text-display text-3xl md:text-4xl text-foreground">
          {initialQuery ? 'Search Results' : 'Search'}
        </h1>
        {initialQuery && (
          <p className="text-muted-foreground text-lg">
            Showing results for &quot;{initialQuery}&quot;
          </p>
        )}
      </div>

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search the diaspora community..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                performSearch(searchQuery)
              }
            }}
          />
        </div>
        <Button 
          onClick={() => performSearch(searchQuery)}
          className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)]"
          disabled={loading}
        >
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-full md:w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="user">People</SelectItem>
            <SelectItem value="job">Jobs</SelectItem>
            <SelectItem value="event">Events</SelectItem>
            <SelectItem value="service">Services</SelectItem>
            <SelectItem value="post">Posts</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedCountry} onValueChange={setSelectedCountry}>
          <SelectTrigger className="w-full md:w-48">
            <MapPin className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All countries" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All countries</SelectItem>
            <SelectItem value="united kingdom"><CountryFlag country="United Kingdom" /> United Kingdom</SelectItem>
            <SelectItem value="united states"><CountryFlag country="United States" /> United States</SelectItem>
            <SelectItem value="ireland"><CountryFlag country="Ireland" /> Ireland</SelectItem>
            <SelectItem value="canada"><CountryFlag country="Canada" /> Canada</SelectItem>
            <SelectItem value="nigeria"><CountryFlag country="Nigeria" /> Nigeria</SelectItem>
            <SelectItem value="ghana"><CountryFlag country="Ghana" /> Ghana</SelectItem>
            <SelectItem value="kenya"><CountryFlag country="Kenya" /> Kenya</SelectItem>
            <SelectItem value="uganda"><CountryFlag country="Uganda" /> Uganda</SelectItem>
            <SelectItem value="tanzania"><CountryFlag country="Tanzania" /> Tanzania</SelectItem>
            <SelectItem value="jamaica"><CountryFlag country="Jamaica" /> Jamaica</SelectItem>
            <SelectItem value="trinidad and tobago"><CountryFlag country="Trinidad and Tobago" /> Trinidad & Tobago</SelectItem>
            <SelectItem value="barbados"><CountryFlag country="Barbados" /> Barbados</SelectItem>
          </SelectContent>
        </Select>

        {(selectedType !== 'all' || selectedCountry !== 'all') && (
          <Button
            variant="outline"
            onClick={() => {
              setSelectedType('all')
              setSelectedCountry('all')
            }}
          >
            <X className="h-4 w-4 mr-2" />
            Clear filters
          </Button>
        )}
      </div>

      {/* Results */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">
            {browsing ? 'Members on Jamii' : `${filteredResults.length} Results Found`}
          </h2>
          <div className="text-sm text-muted-foreground">
            {loading && 'Searching...'}
          </div>
        </div>

        {filteredResults.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredResults.map((result) => (
              <ResultCard key={`${result.type}-${result.id}`} result={result} />
            ))}
          </div>
        ) : searchQuery ? (
          <Card className="text-center py-12">
            <CardContent>
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No results found
              </h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search terms or filters
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedType('all')
                  setSelectedCountry('all')
                  setResults([])
                  setSearched(false)
                }}
              >
                Clear Search
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Start Your Search
              </h3>
              <p className="text-muted-foreground">
                Search for people, jobs, events, services, and posts in the African & Caribbean diaspora community
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading...</div>}>
      <SearchPageContent />
    </Suspense>
  )
}