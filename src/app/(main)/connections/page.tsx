'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Search,
  MapPin,
  Briefcase,
  Users,
  UserPlus,
  UserCheck,
  Star,
  Clock,
  Filter,
  Globe,
  Heart,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { getUserProfile, listConnections, searchUsers, respondToConnection, cancelConnection } from '@/lib/api/client'
import ConnectDialog from '@/components/features/ConnectDialog'
import { getCountryFlag } from '@/lib/country-flag'
import { CountryPicker } from '@/components/features/CountryPicker'
import { CountriesPrompt } from '@/components/features/CountriesPrompt'
import { ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES } from '@/lib/pending-countries'
import type { AuthorSummary, ConnectionWithProfile as Connection, Profile } from '@/types/database'

// full_name is nullable in the profiles table; every display path needs a fallback.
const displayName = (p: AuthorSummary) => p.full_name ?? 'Community member'
const initials = (p: AuthorSummary) =>
  displayName(p).split(' ').map((n) => n[0]).slice(0, 2).join('')

export default function ConnectionsPage() {
  const [user, setUser] = useState<Profile | null>(null)
  const [connections, setConnections] = useState<Connection[]>([])
  const [members, setMembers] = useState<AuthorSummary[]>([])
  const [pendingRequests, setPendingRequests] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('members')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('')
  const [selectedHeritage, setSelectedHeritage] = useState('')

  useEffect(() => {
    loadUser()
    loadConnections()
  }, [])

  const loadUser = async () => {
    try {
      const { data } = await getUserProfile<Profile>()
      setUser(data)
    } catch (error) {
      console.error('Error loading user:', error)
    }
  }

  function memberParams() {
    return {
      limit: 50,
      q: searchQuery.trim() || undefined,
      country: selectedCountry || undefined,
      heritage: selectedHeritage || undefined,
    }
  }

  const loadConnections = async () => {
    try {
      setLoading(true)

      const [connectionsResult, membersResult] = await Promise.all([
        listConnections<Connection>(),
        searchUsers<AuthorSummary>(memberParams()),
      ])

      if (connectionsResult.error) throw connectionsResult.error
      if (membersResult.error) throw membersResult.error

      const rows = connectionsResult.data ?? []
      // One request returns both lists; split by status rather than refetching.
      setConnections(rows.filter((c) => c.status === 'accepted'))
      setPendingRequests(rows.filter((c) => c.status === 'pending'))
      setMembers(membersResult.data ?? [])
    } catch (error) {
      console.error('Error loading connections:', error)
      toast.error('Failed to load connections')
      setConnections([])
      setPendingRequests([])
      setMembers([])
    } finally {
      setLoading(false)
    }
  }

  // All members come from the whole directory, so search and filters run on
  // the server and narrow the list. Skip the first run: loadConnections already
  // fetched it.
  const filtersKey = `${searchQuery.trim()}|${selectedCountry}|${selectedHeritage}`
  const [lastFiltersKey, setLastFiltersKey] = useState(filtersKey)
  useEffect(() => {
    if (filtersKey === lastFiltersKey) return
    const timer = setTimeout(async () => {
      setLastFiltersKey(filtersKey)
      const { data } = await searchUsers<AuthorSummary>(memberParams())
      setMembers(data ?? [])
    }, 300)
    return () => clearTimeout(timer)
    // memberParams reads the same three values as filtersKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, lastFiltersKey])

  // My connections and requests are already loaded, so filter them here.
  const matchesFilters = (p: AuthorSummary) => {
    const q = searchQuery.trim().toLowerCase()
    if (selectedCountry && p.country?.toLowerCase() !== selectedCountry.toLowerCase()) return false
    if (selectedHeritage && !p.heritage_countries?.some((c) => c.toLowerCase() === selectedHeritage.toLowerCase())) return false
    if (!q) return true
    return [p.full_name, p.profession, p.company, p.location, p.country, ...(p.heritage_countries ?? [])]
      .some((v) => v?.toLowerCase().includes(q))
  }

  // Opens the request dialog, where the member can add a note (or ask for a suggested one).
  const [connectTarget, setConnectTarget] = useState<{ id: string; full_name: string | null } | null>(null)
  const handleConnect = (person: { id: string; full_name: string | null }) => setConnectTarget(person)

  const handleRespond = async (connectionId: string, status: 'accepted' | 'declined') => {
    const { error } = await respondToConnection(connectionId, status)
    if (error) {
      console.error('Error answering connection request:', error)
      toast.error(error.message)
      return
    }
    toast.success(status === 'accepted' ? 'Connection request accepted!' : 'Request declined')
    loadConnections()
  }

  const handleCancel = async (connectionId: string) => {
    const { error } = await cancelConnection(connectionId)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Request withdrawn')
    loadConnections()
  }

  // A pending row is either a request to me (I can answer it) or one I sent (I can withdraw it).
  const incomingRequests = pendingRequests.filter((c) => user && c.addressee_id === user.id && matchesFilters(c.profile))
  const sentRequests = pendingRequests.filter((c) => user && c.requester_id === user.id && matchesFilters(c.profile))
  const visibleConnections = connections.filter((c) => matchesFilters(c.profile))
  // Everyone but me; people I already know show where we stand instead of Connect.
  const visibleMembers = members.filter((p) => p.id !== user?.id)
  const rowWith = (profileId: string) =>
    [...connections, ...pendingRequests].find((c) => c.profile.id === profileId)

  // Renders a person. Callers pass a profile directly (suggestions) or the
  // other party of a connection row (`connection.profile`).
  const UserCard = ({ user, connectionId, showConnectButton = false, showAcceptButton = false, showCancelButton = false, connected = false }: {
    user: AuthorSummary,
    connectionId?: string,
    showConnectButton?: boolean,
    showAcceptButton?: boolean,
    showCancelButton?: boolean,
    connected?: boolean
  }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="relative">
            <Avatar className="h-12 w-12 border-2 border-[var(--terracotta)]/20">
              <AvatarImage src={user.avatar_url ?? undefined} alt={displayName(user)} />
              <AvatarFallback className="bg-[var(--terracotta)]/10 text-[var(--terracotta)]">
                {initials(user)}
              </AvatarFallback>
            </Avatar>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-foreground truncate">
                {displayName(user)}
              </h3>
              {user.is_verified && (
                <Badge variant="secondary" className="bg-[var(--terracotta)]/10 text-[var(--terracotta)] border-[var(--terracotta)]/20">
                  Verified
                </Badge>
              )}
            </div>
            
            {user.profession && (
              <div className="flex items-center space-x-1 text-sm text-muted-foreground mt-1">
                <Briefcase className="h-3 w-3" />
                <span>{user.profession}</span>
                {user.company && (
                  <>
                    <span>at</span>
                    <span className="font-medium">{user.company}</span>
                  </>
                )}
              </div>
            )}

            {(user.location || user.country) && (
              <div className="flex items-center space-x-1 text-sm text-muted-foreground mt-1">
                <span>{getCountryFlag(user.country ?? '')}</span>
                <MapPin className="h-3 w-3" />
                <span>{[user.location, user.country].filter(Boolean).join(', ')}</span>
              </div>
            )}
            
            {user.heritage_countries?.length > 0 && (
              <div className="flex items-center space-x-1 text-sm text-muted-foreground mt-1">
                <Globe className="h-3 w-3" />
                <span>From {user.heritage_countries.map((c) => `${getCountryFlag(c)} ${c}`).join(', ')}</span>
              </div>
            )}

            {user.bio && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{user.bio}</p>
            )}
            
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center space-x-2">
                {connected && (
                  <Badge variant="secondary">
                    <UserCheck className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                )}
                {showConnectButton && (
                  <Button 
                    size="sm" 
                    className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)]"
                    onClick={() => handleConnect(user)}
                  >
                    <UserPlus className="h-3 w-3 mr-1" />
                    Connect
                  </Button>
                )}
                
                {showAcceptButton && (
                  <>
                    <Button
                      size="sm"
                      className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)]"
                      onClick={() => connectionId && handleRespond(connectionId, 'accepted')}
                    >
                      <UserCheck className="h-3 w-3 mr-1" />
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => connectionId && handleRespond(connectionId, 'declined')}
                    >
                      Decline
                    </Button>
                  </>
                )}

                {showCancelButton && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => connectionId && handleCancel(connectionId)}
                  >
                    Withdraw
                  </Button>
                )}
              </div>
              
              <Link href={`/profile/${user.id}`}>
                <Button size="sm" variant="ghost">
                  View Profile
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {connectTarget && (
        <ConnectDialog
          person={connectTarget}
          open
          onOpenChange={(open) => !open && setConnectTarget(null)}
          onSent={loadConnections}
        />
      )}
      {/* Header */}
      <div className="text-center space-y-4 mb-8">
        <h1 className="text-display text-3xl md:text-4xl font-bold text-foreground">
          Your Network
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Connect with the African & Caribbean diaspora around the world. Build relationships, share experiences, and grow together.
        </p>
        
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-2">
                <Users className="h-5 w-5 text-[var(--terracotta)]" />
                <div className="text-left">
                  <p className="text-2xl font-bold">{connections.length}</p>
                  <p className="text-xs text-muted-foreground">Connections</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-2">
                <UserPlus className="h-5 w-5 text-[var(--terracotta)]" />
                <div className="text-left">
                  <p className="text-2xl font-bold">{pendingRequests.length}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-2">
                <Star className="h-5 w-5 text-[var(--gold)]" />
                <div className="text-left">
                  <p className="text-2xl font-bold">{visibleMembers.length}</p>
                  <p className="text-xs text-muted-foreground">Members</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-2">
                <Globe className="h-5 w-5 text-purple-600" />
                <div className="text-left">
                  <p className="text-2xl font-bold">
                    {
                      // Countries people live in and come from, so a member from
                      // Burundi living in the UK counts both.
                      new Set(
                        [...connections.map((c) => c.profile), ...visibleMembers]
                          .flatMap((p) => [p.country, ...(p.heritage_countries ?? [])])
                          .filter((c): c is string => Boolean(c?.trim()))
                          .map((c) => c.trim().toLowerCase())
                      ).size
                    }
                  </p>
                  <p className="text-xs text-muted-foreground">Countries</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {user && (
        <CountriesPrompt
          profile={user}
          onSaved={(updated) => {
            setUser(updated)
            loadConnections()
          }}
        />
      )}

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search people by name, job or city"
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="w-full md:w-56">
          <CountryPicker
            value={selectedCountry}
            onChange={setSelectedCountry}
            countries={RESIDENCE_COUNTRIES}
            placeholder="Lives anywhere"
            allowClear
          />
        </div>
        <div className="w-full md:w-56">
          <CountryPicker
            value={selectedHeritage}
            onChange={setSelectedHeritage}
            countries={ORIGIN_COUNTRIES}
            placeholder="From anywhere"
            allowClear
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="members" className="flex items-center gap-1.5 px-1 text-xs sm:text-sm">
            <Star className="hidden sm:block h-4 w-4" />
            <span><span className="hidden sm:inline">All </span>Members ({visibleMembers.length})</span>
          </TabsTrigger>
          <TabsTrigger value="connections" className="flex items-center gap-1.5 px-1 text-xs sm:text-sm">
            <Users className="hidden sm:block h-4 w-4" />
            <span><span className="hidden sm:inline">My </span>Connections ({connections.length})</span>
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex items-center gap-1.5 px-1 text-xs sm:text-sm">
            <UserPlus className="hidden sm:block h-4 w-4" />
            <span>Requests ({pendingRequests.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleConnections.map((connection) => (
              <UserCard key={connection.id} user={connection.profile} connectionId={connection.id} />
            ))}
          </div>
          {connections.length > 0 && visibleConnections.length === 0 && (
            <p className="text-center text-muted-foreground py-8">None of your connections match these filters.</p>
          )}
          {connections.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No connections yet
                </h3>
                <p className="text-muted-foreground mb-4">
                  Start building your network by connecting with the diaspora
                </p>
                <Button
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)]"
                  onClick={() => setTab('members')}
                >
                  Find People to Connect
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="members" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleMembers.map((member) => {
              const row = rowWith(member.id)
              const incoming = row?.status === 'pending' && row.addressee_id === user?.id
              const sent = row?.status === 'pending' && row.requester_id === user?.id
              return (
                <UserCard
                  key={member.id}
                  user={member}
                  connectionId={row?.id}
                  showConnectButton={!row}
                  showAcceptButton={incoming}
                  showCancelButton={sent}
                  connected={row?.status === 'accepted'}
                />
              )
            })}
          </div>
          {visibleMembers.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {searchQuery.trim() || selectedCountry || selectedHeritage
                    ? 'No members match. Try another name or clear a filter.'
                    : 'No other members yet. As more people join, they\'ll show up here.'}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="requests" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {incomingRequests.map((request) => (
              <UserCard key={request.id} user={request.profile} connectionId={request.id} showAcceptButton />
            ))}
          </div>
          {incomingRequests.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No requests to answer
                </h3>
                <p className="text-muted-foreground">
                  Connection requests will appear here when you receive them
                </p>
              </CardContent>
            </Card>
          )}

          {sentRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Sent ({sentRequests.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sentRequests.map((request) => (
                  <UserCard key={request.id} user={request.profile} connectionId={request.id} showCancelButton />
                ))}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}