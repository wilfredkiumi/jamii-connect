'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ExternalLink, Mail, MapPin, Phone, TrendingUp, Verified } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import { OwnerBar } from '@/components/features/listings/OwnerBar'
import { getService } from '@/lib/api/client'
import { isFeaturedNow } from '@/lib/promotions'
import { useViewer } from '@/hooks/use-viewer'
import type { ServiceWithProvider } from '@/types/database'
import BusinessBadge from '@/components/features/BusinessBadge'

const PRICING_LABEL: Record<string, string> = {
  fixed: 'fixed price',
  hourly: 'per hour',
  project: 'per project',
  consultation: 'per consultation',
}

function priceText(s: ServiceWithProvider): string {
  if (s.pricing_amount == null) return s.pricing_type === 'custom' ? 'Price on request' : 'Ask for a quote'
  const amount = new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: s.pricing_currency || 'GBP',
    maximumFractionDigits: 2,
  }).format(s.pricing_amount)
  const unit = PRICING_LABEL[s.pricing_type]
  return unit ? `${amount} ${unit}` : amount
}

/** `children` is the server-rendered summary, shown until the live listing has loaded. */
export default function ServiceDetail({ children }: { children?: React.ReactNode }) {
  const { id } = useParams<{ id: string }>()
  const viewer = useViewer()
  const [service, setService] = useState<ServiceWithProvider | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    getService<ServiceWithProvider>(id).then(({ data }) => {
      if (!alive) return
      setService(data)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [id])

  if (loading && children) return children

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl animate-pulse space-y-6">
        <div className="h-8 bg-[var(--clay-200)] rounded w-1/3" />
        <div className="h-72 bg-[var(--clay-200)] rounded" />
      </div>
    )
  }

  if (!service) {
    return (
      <div className="container mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-display text-2xl font-bold text-[var(--clay)]">Service not found</h1>
        <p className="text-[var(--clay-500)]">It may have been removed or paused by the provider.</p>
        <Button asChild>
          <Link href="/services">Browse services</Link>
        </Button>
      </div>
    )
  }

  const name = service.provider.full_name ?? 'Community member'
  const isOwner = viewer?.id === service.provider_id
  const featured = isFeaturedNow(service.featured_until)

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Link
        href="/services"
        className="inline-flex items-center text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)] mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to services
      </Link>

      {isOwner && (
        <OwnerBar
          kind="service"
          id={service.id}
          title={service.service_name}
          featuredUntil={service.featured_until}
          notice={service.is_active ? null : 'This listing is paused, so only you can see it.'}
          blockedReason={service.is_active ? null : 'Resume the listing to promote it'}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-display text-2xl md:text-3xl font-bold text-[var(--clay)] break-words">
                      {service.service_name}
                    </h1>
                    {service.is_verified && <Verified className="h-5 w-5 text-[var(--terracotta)]" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{service.category}</Badge>
                    {featured && (
                      <Badge className="bg-[var(--terracotta)] text-white gap-1">
                        <TrendingUp className="h-3 w-3" />
                        Featured
                      </Badge>
                    )}
                    {(service.location || service.country) && (
                      <span className="flex items-center gap-1 text-sm text-[var(--clay-500)]">
                        <MapPin className="h-4 w-4" />
                        {[service.location, service.country].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                  <p className="text-lg font-semibold text-[var(--clay)]">{priceText(service)}</p>
                </div>
                <ContentActionsMenu
                  type="service"
                  id={service.id}
                  ownerId={service.provider_id}
                  redirectTo={isOwner ? '/my-listings?tab=services' : '/services'}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="whitespace-pre-line text-[var(--clay-600)] leading-relaxed">{service.description}</p>
              {service.service_area.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-[var(--clay)] mb-2">Areas covered</h2>
                  <div className="flex flex-wrap gap-2">
                    {service.service_area.map((area) => (
                      <Badge key={area} variant="outline">
                        {area}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Get in touch</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {service.contact_phone && (
                <Button asChild className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
                  <a href={`tel:${service.contact_phone}`}>
                    <Phone className="h-4 w-4 mr-2" />
                    Call {service.contact_phone}
                  </a>
                </Button>
              )}
              {service.contact_email && (
                <Button asChild variant="outline" className="w-full">
                  <a href={`mailto:${service.contact_email}?subject=${encodeURIComponent(`Enquiry via Join Jamii: ${service.service_name}`)}`}>
                    <Mail className="h-4 w-4 mr-2" />
                    Email
                  </a>
                </Button>
              )}
              {service.website && (
                <Button asChild variant="outline" className="w-full">
                  <a href={service.website} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Website
                  </a>
                </Button>
              )}
              {!service.contact_phone && !service.contact_email && !service.website && (
                <p className="text-sm text-[var(--clay-500)]">
                  No contact details yet. Message {name} through their profile.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Provided by</CardTitle>
            </CardHeader>
            <CardContent>
              <Link href={`/profile/${service.provider.id}`} className="flex items-center gap-3 group">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={service.provider.avatar_url ?? undefined} alt={name} />
                  <AvatarFallback>{name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-medium text-[var(--clay)] group-hover:text-[var(--terracotta)]">
                    {name} <BusinessBadge accountType={service.provider.account_type} />
                  </p>
                  {service.provider.profession && (
                    <p className="text-sm text-[var(--clay-500)] truncate">{service.provider.profession}</p>
                  )}
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
