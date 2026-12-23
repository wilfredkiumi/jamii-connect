'use client'

import { useState } from 'react'
import type { Job } from '@/types/database'
import Link from 'next/link'
import { RemoteImage } from '@/components/ui/remote-image'
import { formatDistanceToNow } from 'date-fns'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  MapPin,
  Clock,
  Banknote,
  Building2,
  Bookmark,
  ExternalLink,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSaved } from '@/lib/saved-items'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import { CountryFlag } from '@/components/ui/country-flag'
import { sentenceCase } from '@/lib/utils'
import { isFeaturedNow } from '@/lib/promotions'

interface JobCardProps {
  job: Job
  /** Bookmarking is per-viewer UI state, not a column on the job row. */
  bookmarked?: boolean
  onBookmark?: (jobId: string) => void
  onApply?: (jobId: string) => void
}

export default function JobCard({ job, onBookmark, onApply }: JobCardProps) {
  const [isBookmarked, toggleSaved] = useSaved('job', job.id)
  const [removed, setRemoved] = useState(false)

  const handleBookmark = () => {
    const saved = toggleSaved()
    toast.success(saved ? 'Saved on this device' : 'Removed from saved')
    onBookmark?.(job.id)
  }

  const handleApply = () => {
    onApply?.(job.id)
  }

  const formatSalary = () => {
    if (!job.salary_min && !job.salary_max) return null
    
    const formatAmount = (amount: number) => {
      return new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: job.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount)
    }

    if (job.salary_min && job.salary_max) {
      return `${formatAmount(job.salary_min)} - ${formatAmount(job.salary_max)}`
    }
    
    if (job.salary_min) {
      return `From ${formatAmount(job.salary_min)}`
    }
    
    if (job.salary_max) {
      return `Up to ${formatAmount(job.salary_max)}`
    }
  }



  const getExperienceLevel = (level: string) => {
    const levels = {
      'entry': 'Entry level',
      'mid': 'Mid level',
      'senior': 'Senior level',
      'executive': 'Executive',
    }
    return levels[level as keyof typeof levels] || level
  }


  if (removed) return null

  return (
    <Card className="w-full border border-[var(--clay-200)] hover:border-[var(--clay-300)] transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {job.company_logo && (
              <div className="w-12 h-12 relative rounded-lg overflow-hidden border border-[var(--clay-200)]">
                <RemoteImage
                  src={job.company_logo}
                  alt={`${job.company} logo`}
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <Link href={`/jobs/${job.id}`} className="hover:underline">
                <h3 className="font-semibold text-[var(--clay)] text-lg leading-tight">{job.title}</h3>
              </Link>
              <div className="flex items-center space-x-2 mt-1">
                <Building2 className="h-4 w-4 text-[var(--clay-500)]" />
                <span className="text-[var(--clay-600)] font-medium">{job.company}</span>
                {job.company_size && (
                  <>
                    <span className="text-[var(--clay-500)]">•</span>
                    <span className="text-[var(--clay-500)] text-sm">{job.company_size}</span>
                  </>
                )}
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <CountryFlag country={job.country} />
                <MapPin className="h-4 w-4 text-[var(--clay-500)]" />
                <span className="text-[var(--clay-500)] text-sm">{job.location}, {job.country}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <ContentActionsMenu type="job" id={job.id} ownerId={job.posted_by} onDeleted={() => setRemoved(true)}>
                <DropdownMenuItem asChild>
                  <Link href={`/jobs/${job.id}`}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View details
                  </Link>
                </DropdownMenuItem>
            </ContentActionsMenu>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {job.tier === 'featured' && isFeaturedNow(job.featured_until) && <Badge>Featured</Badge>}
            {job.is_diaspora_friendly && <Badge variant="outline">Diaspora friendly</Badge>}
            {job.visa_sponsorship && <Badge variant="outline">Visa sponsorship</Badge>}
            <Badge variant="secondary">
              {sentenceCase(job.job_type)}
            </Badge>
            <Badge variant="secondary">
              {sentenceCase(job.work_type)}
            </Badge>
            <Badge variant="outline">
              {getExperienceLevel(job.experience_level)}
            </Badge>
          </div>

          <p className="text-[var(--clay-600)] text-sm line-clamp-2">{job.description}</p>

          {job.skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {job.skills.slice(0, 5).map((skill, index) => (
                <span
                  key={index}
                  className="inline-block px-2 py-1 bg-[var(--clay-100)] text-[var(--clay-500)] text-xs rounded-full"
                >
                  {skill}
                </span>
              ))}
              {job.skills.length > 5 && (
                <span className="inline-block px-2 py-1 bg-[var(--clay-100)] text-[var(--clay-500)] text-xs rounded-full">
                  +{job.skills.length - 5} more
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 whitespace-nowrap text-sm text-[var(--clay-500)]">
            <div className="flex items-center space-x-4">
              {formatSalary() && (
                <div className="flex items-center space-x-1">
                  <Banknote className="h-4 w-4" />
                  <span>{formatSalary()}</span>
                </div>
              )}
              <div className="flex items-center space-x-1">
                <Users className="h-4 w-4" />
                <span>{job.applications_count} {job.applications_count === 1 ? 'applicant' : 'applicants'}</span>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="h-4 w-4" />
              <span>{formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}</span>
            </div>
          </div>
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
              <Link href={`/jobs/${job.id}`}>View details</Link>
            </Button>
            <Button
              size="sm"
              className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white"
              onClick={handleApply}
            >
              Apply now
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
