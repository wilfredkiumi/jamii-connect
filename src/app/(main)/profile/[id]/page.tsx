'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Briefcase, Calendar, Clock, ExternalLink, Globe, Loader2, MapPin, Shield, User, UserCheck, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import { PhotoGallery } from '@/components/features/PhotoGallery'
import { useViewerState } from '@/hooks/use-viewer'
import { getMember, respondToConnection } from '@/lib/api/client'
import ConnectDialog from '@/components/features/ConnectDialog'
import VouchButton from '@/components/features/VouchButton'
import BusinessPanel from '@/components/features/BusinessPanel'
import BusinessBadge from '@/components/features/BusinessBadge'
import { getCountryFlag } from '@/lib/country-flag'
import { genderLabel } from '@/lib/gender'
import type { MemberProfile } from '@/types/database'

const nameOf = (m: MemberProfile) => m.full_name ?? m.username ?? 'Jamii member'

function ConnectButton({ member, onChanged }: { member: MemberProfile; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [composing, setComposing] = useState(false)
  const { connection } = member

  const run = async (action: () => Promise<{ error: Error | null }>, success: string) => {
    setBusy(true)
    const { error } = await action()
    if (error) toast.error(error.message)
    else toast.success(success)
    await onChanged()
    setBusy(false)
  }

  if (connection?.status === 'accepted') {
    return (
      <Button variant="outline" disabled>
        <UserCheck className="h-4 w-4 mr-2" />
        Connected
      </Button>
    )
  }
  // A declined request still reads as sent, so nobody is told they were turned down.
  if (connection?.sent_by_me) {
    return (
      <Button variant="outline" disabled>
        <Clock className="h-4 w-4 mr-2" />
        Request sent
      </Button>
    )
  }
  const accept = connection?.status === 'pending'
  return (
    <>
    <ConnectDialog
      person={{ id: member.id, full_name: member.full_name }}
      open={composing}
      onOpenChange={setComposing}
      onSent={onChanged}
    />
    <Button
      disabled={busy}
      className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
      onClick={() =>
        accept
          ? run(() => respondToConnection(connection.id, 'accepted'), 'You are now connected')
          : setComposing(true)
      }
    >
      {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
      {accept ? 'Accept request' : 'Connect'}
    </Button>
    </>
  )
}

function Tags({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null
  return (
    <div>
      <h3 className="text-sm font-medium mb-2">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Badge key={item} variant="secondary">{item}</Badge>
        ))}
      </div>
    </div>
  )
}

export default function MemberProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { viewer, loaded: viewerLoaded } = useViewerState()
  const signedOut = viewerLoaded && !viewer
  const [member, setMember] = useState<MemberProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await getMember<MemberProfile>(id)
    if (data) setMember(data)
    else setError(error?.message ?? 'Something went wrong')
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (!member) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl text-center">
        {error === null ? (
          <Loader2 className="h-8 w-8 mx-auto animate-spin text-[var(--clay-400)]" />
        ) : error === 'Profile not found' ? (
          <>
            <h1 className="text-display text-2xl font-bold text-[var(--clay)] mb-2">This profile is not available</h1>
            <p className="text-[var(--clay-600)] mb-6">It may be private, or the member may have left Jamii.</p>
            <Button asChild variant="outline">
              <Link href={viewer ? '/connections' : '/search'}>Find members</Link>
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-display text-2xl font-bold text-[var(--clay)] mb-2">We could not load this profile</h1>
            <Button
              variant="outline"
              onClick={() => {
                setError(null)
                load()
              }}
            >
              Try again
            </Button>
          </>
        )}
      </div>
    )
  }

  const name = nameOf(member)
  const isOwn = viewer?.id === member.id
  const place = [member.location, member.country].filter(Boolean).join(', ')
  const work = [member.profession, member.company].filter(Boolean).join(' at ')
  const hasDetails = [member.skills, member.languages, member.interests].some((list) => list?.length)

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
      {!member.is_public_profile && (
        <p className="rounded-lg bg-[var(--clay-100)] px-4 py-3 text-sm text-[var(--clay-700)]">
          {isOwn
            ? 'Your profile is private, so other members cannot open this page.'
            : 'This profile is private. You can see it because you are a moderator.'}
        </p>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Avatar className="w-20 h-20 border-4 border-[var(--terracotta)]/20 shrink-0">
              <AvatarImage src={member.avatar_url ?? undefined} alt={name} className="object-cover" />
              <AvatarFallback className="text-xl bg-[var(--terracotta)] text-white">
                {name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h1 className="text-display text-2xl font-bold text-foreground break-words">
                {name}
                {member.is_verified && (
                  <Shield aria-label="Verified" className="inline h-5 w-5 ml-2 text-[var(--terracotta)]" />
                )}
                <BusinessBadge accountType={member.account_type} className="ml-2" />
              </h1>
              <div className="mt-1 space-y-1 text-sm text-muted-foreground">
                {work && <p><Briefcase className="inline h-4 w-4 mr-2" />{work}</p>}
                {place && (
                  <p>
                    <MapPin className="inline h-4 w-4 mr-2" />
                    {member.country && `${getCountryFlag(member.country)} `}{place}
                  </p>
                )}
                {member.heritage_countries?.length > 0 && (
                  <p>
                    <Globe className="inline h-4 w-4 mr-2" />
                    From {member.heritage_countries.map((c) => `${getCountryFlag(c)} ${c}`).join(', ')}
                  </p>
                )}
                {genderLabel(member.gender, member.gender_description) && (
                  <p>
                    <User className="inline h-4 w-4 mr-2" />
                    {genderLabel(member.gender, member.gender_description)}
                  </p>
                )}
                <p>
                  <Calendar className="inline h-4 w-4 mr-2" />
                  Joined {new Date(member.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long' })}
                </p>
              </div>
            </div>
            {viewer && !isOwn && <ContentActionsMenu type="profile" id={member.id} ownerId={member.id} />}
          </div>

          {(member.is_mentor || member.is_seeking_mentorship) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {member.is_mentor && <Badge className="bg-[var(--terracotta)] text-white">Mentor</Badge>}
              {member.is_seeking_mentorship && <Badge variant="outline">Seeking mentorship</Badge>}
            </div>
          )}
          {member.account_type === 'business' && <BusinessPanel profileId={member.id} signedIn={Boolean(viewer)} isOwn={isOwn} />}
          {member.bio && <p className="mt-4 text-[var(--clay-700)] whitespace-pre-wrap break-words">{member.bio}</p>}

          <div className="flex flex-wrap items-center gap-4 mt-5">
            {signedOut && (
              <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
                <Link href={`/signup?callbackUrl=${encodeURIComponent(`/profile/${member.id}`)}`}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Join Jamii to connect
                </Link>
              </Button>
            )}
            {viewer &&
              (isOwn ? (
                <Button asChild variant="outline">
                  <Link href="/profile">Edit your profile</Link>
                </Button>
              ) : member.account_type === 'business' ? null : (
                <>
                  <ConnectButton member={member} onChanged={load} />
                  <VouchButton memberId={member.id} firstName={member.full_name?.split(' ')[0] || 'them'} />
                </>
              ))}
            {[
              { label: 'LinkedIn', url: member.linkedin_url },
              { label: 'Website', url: member.website_url },
            ].map(
              ({ label, url }) =>
                url && (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center text-sm text-[var(--terracotta)] hover:underline"
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    {label}
                  </a>
                )
            )}
          </div>
        </CardContent>
      </Card>

      {viewer ? (
        <PhotoGallery
          photos={member.photos}
          ownerId={member.id}
          ownerName={name}
          onChange={(update) => setMember((m) => m && { ...m, photos: update(m.photos) })}
        />
      ) : signedOut ? (
        <p className="text-sm text-[var(--clay-600)] text-center">
          <Link href={`/login?callbackUrl=${encodeURIComponent(`/profile/${member.id}`)}`} className="text-[var(--terracotta)] hover:underline">
            Log in
          </Link>{' '}
          to see {name.split(' ')[0]}&apos;s photos and send a connection request.
        </p>
      ) : null}

      {hasDetails && (
        <Card>
          <CardHeader>
            <CardTitle>Skills and interests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tags title="Skills" items={member.skills} />
            <Tags title="Languages" items={member.languages} />
            <Tags title="Interests" items={member.interests} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
