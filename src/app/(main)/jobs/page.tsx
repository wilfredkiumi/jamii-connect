'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import JobCard from '@/components/features/JobCard'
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
  Banknote,
  Plus,
  SlidersHorizontal,
  
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import { getUserProfile, listJobs, searchJobs } from '@/lib/api/client'
import { PromoteButton } from '@/components/features/listings/PromoteButton'
import type { Job, Profile } from '@/types/database'
import { sentenceCase } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('all')
  const [selectedJobType, setSelectedJobType] = useState('all')
  const [selectedWorkType, setSelectedWorkType] = useState('all')
  const [selectedExperience, setSelectedExperience] = useState('all')
  const [salaryRange, setSalaryRange] = useState('all')
  const [diasporaFriendlyOnly, setDiasporaFriendlyOnly] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [user, setUser] = useState<Profile | null>(null)

  useEffect(() => {
    loadUser()
    loadJobs()
  }, [])

  const loadUser = async () => {
    try {
      const { data } = await getUserProfile<Profile>()
      setUser(data)
    } catch (error) {
      console.error('Error loading user:', error)
    }
  }

  const loadJobs = async () => {
    try {
      setLoading(true)
      const { data, error } = await listJobs<Job>({ limit: 50 })

      if (error) {
        throw error
      }

      setJobs(data ?? [])
    } catch (error) {
      console.error('Error loading jobs:', error)
      toast.error('Failed to load jobs')
      setJobs([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadJobs()
      return
    }

    try {
      setLoading(true)
      const { data, error } = await searchJobs<Job>(searchQuery)
      
      if (error) {
        throw error
      }
      
      setJobs(data ?? [])
    } catch (error) {
      console.error('Error searching jobs:', error)
      toast.error('Failed to search jobs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery) {
        handleSearch()
      } else {
        loadJobs()
      }
    }, 500)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const countries = [
    'Kenya', 'Nigeria', 'Ghana', 'South Africa', 'Ethiopia', 'Uganda', 'Tanzania',
    'Jamaica', 'Trinidad and Tobago', 'Barbados', 'Haiti',
    'United States', 'United Kingdom', 'Canada', 'France', 'Germany', 'Australia'
  ]

  const jobTypes = ['full-time', 'part-time', 'contract', 'freelance', 'internship']
  const workTypes = ['remote', 'hybrid', 'on-site']
  const experienceLevels = ['entry', 'mid', 'senior', 'executive']
  const salaryRanges = [
    { label: 'Under $50K', value: '0-50000' },
    { label: '$50K - $75K', value: '50000-75000' },
    { label: '$75K - $100K', value: '75000-100000' },
    { label: '$100K - $150K', value: '100000-150000' },
    { label: '$150K+', value: '150000+' },
  ]

  const industries = [
    'Technology', 'Finance', 'Healthcare', 'Education', 'Marketing',
    'Business Services', 'Nonprofit', 'Government', 'Retail', 'Manufacturing'
  ]

  const filteredJobs = jobs.filter(job => {
    if (searchQuery && !job.title.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !job.company.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    if (selectedCountry !== 'all' && job.country.toLowerCase() !== selectedCountry) {
      return false
    }
    if (selectedJobType !== 'all' && job.job_type !== selectedJobType) {
      return false
    }
    if (selectedWorkType !== 'all' && job.work_type !== selectedWorkType) {
      return false
    }
    if (selectedExperience !== 'all' && job.experience_level !== selectedExperience) {
      return false
    }
    if (diasporaFriendlyOnly && !job.is_diaspora_friendly) {
      return false
    }
    return true
  })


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
        tone="terracotta"
        title="Jobs"
        description="Roles with employers who understand the diaspora, including visa sponsorship."
        facts={
          jobs.length > 0
            ? [
                `${jobs.length} open`,
                `${new Set(jobs.map((j) => j.company)).size} employers`,
                `${jobs.filter((j) => j.visa_sponsorship).length} with visa sponsorship`,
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
                    placeholder="Job title or company"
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
              </div>

              {/* Job type */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Job type</label>
                <Select value={selectedJobType} onValueChange={setSelectedJobType}>
                  <SelectTrigger className="w-full">
                    <Briefcase className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    {jobTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {sentenceCase(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Work type */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Work type</label>
                <Select value={selectedWorkType} onValueChange={setSelectedWorkType}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="All work types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All work types</SelectItem>
                    {workTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {sentenceCase(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Experience level */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Experience level</label>
                <Select value={selectedExperience} onValueChange={setSelectedExperience}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="All levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All levels</SelectItem>
                    {experienceLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level === 'entry' ? 'Entry level' : 
                         level === 'mid' ? 'Mid level' : 
                         level === 'senior' ? 'Senior level' : 'Executive'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Salary range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Salary range</label>
                <Select value={salaryRange} onValueChange={setSalaryRange}>
                  <SelectTrigger className="w-full">
                    <Banknote className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="All salaries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All salaries</SelectItem>
                    {salaryRanges.map((range) => (
                      <SelectItem key={range.value} value={range.value}>
                        {range.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Diaspora friendly */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="diaspora-friendly"
                  checked={diasporaFriendlyOnly}
                  onCheckedChange={(checked) => setDiasporaFriendlyOnly(checked === true)}
                />
                <label htmlFor="diaspora-friendly" className="text-sm font-medium">
                  Diaspora friendly only
                </label>
              </div>

              {/* Post Job Button */}
              <Button asChild className="w-full bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white">
                <Link href="/jobs/post">
                  <Plus className="h-4 w-4 mr-2" />
                  Post a job
                </Link>
              </Button>
              {user && (
                <Button asChild variant="outline" className="w-full">
                  <Link href="/my-listings?tab=jobs">Manage my jobs</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Jobs List */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'}
              </h2>
            </div>
            
            {/* Sort Options */}
            <Select defaultValue="recent">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most recent</SelectItem>
                <SelectItem value="relevant">Most relevant</SelectItem>
                <SelectItem value="salary-high">Highest salary</SelectItem>
                <SelectItem value="applications">Most applied</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-6">
            {filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <div key={job.id}>
                  <JobCard job={job} />
                  {user && job.posted_by === user.id && (
                    <div className="mt-2">
                      <PromoteButton kind="job" id={job.id} title={job.title} featuredUntil={job.featured_until} />
                    </div>
                  )}
                </div>
              ))
            ) : (
              <Card className="text-center py-12">
                <CardContent>
                  <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    No jobs found
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Try adjusting your filters or search terms
                  </p>
                  <Button variant="outline" onClick={() => {
                    setSearchQuery('')
                    setSelectedCountry('all')
                    setSelectedJobType('all')
                    setSelectedWorkType('all')
                    setSelectedExperience('all')
                    setSalaryRange('all')
                    setDiasporaFriendlyOnly(false)
                  }}>
                    Clear filters
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
