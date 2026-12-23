'use client'

import BioHelper from '@/components/features/BioHelper'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import {
  MapPin,
  Briefcase,
  Calendar,
  Edit,
  Save,
  X,
  Plus,
  Users,
  Star,
  MessageCircle,
  ExternalLink,
  Award,
  Globe,
  Heart,
  Target,
  Settings,
  Shield,
} from 'lucide-react'
import { differenceInMonths } from 'date-fns'
import { toast } from 'sonner'
import { AccountDataCard } from '@/components/features/AccountDataCard'
import { ProfilePhoto } from '@/components/features/ProfilePhoto'
import { PhotoGallery } from '@/components/features/PhotoGallery'
import { getMember, getUserProfile, updateUserProfile } from '@/lib/api/client'
import { GENDER_OPTIONS, genderLabel } from '@/lib/gender'
import type { Gender } from '@/types/database'
import { CountryPicker } from '@/components/features/CountryPicker'
import { ResidenceWarning } from '@/components/features/DiasporaNotice'
import { useTrust } from '@/hooks/use-trust'
import { ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES } from '@/lib/pending-countries'
import type { MemberProfile, Photo, ProfileWithStats as Profile } from '@/types/database'
import { CountryFlag } from '@/components/ui/country-flag'

// The schema stores a single nullable full_name and a heritage_countries array;
// the UI presents a display name and a primary heritage country.
const displayName = (p: Profile) => p.full_name ?? 'Your profile'
const initials = (p: Profile) =>
  displayName(p).split(' ').map((n) => n[0]).slice(0, 2).join('')
const monthsSince = (date: string) => differenceInMonths(new Date(), new Date(date))
const heritage = (p: Profile) => p.heritage_countries?.[0] ?? null

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [photos, setPhotos] = useState<Photo[] | null>(null)
  const [loading, setLoading] = useState(true)
  const { trust } = useTrust()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editedProfile, setEditedProfile] = useState<Partial<Profile>>({})
  const [newSkill, setNewSkill] = useState('')

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      setLoading(true)
      const { data, error } = await getUserProfile<Profile>()

      if (error || !data) {
        toast.error('Please log in to view your profile')
        setProfile(null)
        return
      }

      setProfile(data)
      setEditedProfile(data)

      const member = await getMember<MemberProfile>(data.id)
      if (member.data) setPhotos(member.data.photos)
      else toast.error('We could not load your photos')
    } catch (error) {
      console.error('Error loading profile:', error)
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!editedProfile.full_name?.trim()) {
      toast.error('Please add your name')
      return
    }
    try {
      setSaving(true)
      
      // Only allowlisted columns are accepted by PATCH /api/profile; anything
      // else in this object is ignored server-side.
      const updateData = {
        full_name: editedProfile.full_name.trim(),
        bio: editedProfile.bio,
        location: editedProfile.location,
        country: editedProfile.country,
        heritage_countries: editedProfile.heritage_countries,
        gender: editedProfile.gender ?? null,
        gender_description: editedProfile.gender === 'self_described' ? editedProfile.gender_description?.trim() || null : null,
        profession: editedProfile.profession,
        company: editedProfile.company,
        education: editedProfile.education,
        skills: editedProfile.skills,
        languages: editedProfile.languages,
        interests: editedProfile.interests,
        linkedin_url: editedProfile.linkedin_url,
        twitter_url: editedProfile.twitter_url,
        website_url: editedProfile.website_url,
        is_mentor: editedProfile.is_mentor,
        is_seeking_mentorship: editedProfile.is_seeking_mentorship,
        is_public_profile: editedProfile.is_public_profile,
        whatsapp_number: editedProfile.whatsapp_number,
      }

      const { data: saved, error } = await updateUserProfile<Profile>(updateData)
      if (error) throw error
      // The PATCH response has no activity counts, so keep the ones we loaded.
      if (saved) setProfile((current) => ({ ...current, ...saved }))
      setEditing(false)
      toast.success('Profile updated successfully')
    } catch (error) {
      console.error('Error saving profile:', error)
      toast.error('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditedProfile(profile || {})
    setEditing(false)
  }

  const addSkill = (skill: string) => {
    if (skill.trim() && !editedProfile.skills?.includes(skill.trim())) {
      setEditedProfile({
        ...editedProfile,
        skills: [...(editedProfile.skills || []), skill.trim()]
      })
      setNewSkill('')
    }
  }

  const removeSkill = (skillToRemove: string) => {
    setEditedProfile({
      ...editedProfile,
      skills: editedProfile.skills?.filter(skill => skill !== skillToRemove) || []
    })
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center space-x-4">
            <div className="w-24 h-24 bg-[var(--clay-200)] rounded-full"></div>
            <div className="space-y-2">
              <div className="h-6 bg-[var(--clay-200)] rounded w-48"></div>
              <div className="h-4 bg-[var(--clay-200)] rounded w-32"></div>
            </div>
          </div>
          <div className="h-96 bg-[var(--clay-200)] rounded"></div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-8 text-center">
        <h1 className="text-display text-2xl text-foreground mb-4">Profile not found</h1>
        <p className="text-muted-foreground">Please log in to view your profile.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Profile Header */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-6">
              <ProfilePhoto
                url={profile.avatar_url}
                name={displayName(profile)}
                initials={initials(profile)}
                onChange={(avatar_url) => setProfile({ ...profile, avatar_url })}
              />
              <div>
                <div className="flex items-center space-x-2">
                  {editing ? (
                    <div>
                      <label htmlFor="profile-full-name" className="sr-only">Your name</label>
                      <Input
                        id="profile-full-name"
                        value={editedProfile.full_name ?? ''}
                        onChange={(e) => setEditedProfile({ ...editedProfile, full_name: e.target.value })}
                        placeholder="Your name"
                        maxLength={120}
                        autoComplete="name"
                        className="text-xl font-semibold h-11 max-w-xs"
                      />
                    </div>
                  ) : (
                    <h1 className="text-display text-3xl text-foreground">{displayName(profile)}</h1>
                  )}
                  {profile.is_verified && (
                    <Shield className="h-6 w-6 text-[var(--terracotta)]" />
                  )}
                </div>
                {(profile.profession || profile.company) && (
                  <div className="flex items-center space-x-2 text-muted-foreground mt-1">
                    <Briefcase className="h-4 w-4" />
                    {profile.profession && <span>{profile.profession}</span>}
                    {profile.profession && profile.company && <span>at</span>}
                    {profile.company && (
                      <span className="font-medium text-[var(--terracotta)]">{profile.company}</span>
                    )}
                  </div>
                )}
                {(profile.location || profile.country) && (
                  <div className="flex items-center space-x-2 text-muted-foreground mt-1">
                    {profile.country && <CountryFlag country={profile.country} />}
                    <MapPin className="h-4 w-4" />
                    <span>{[profile.location, profile.country].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                {heritage(profile) && (
                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-sm text-muted-foreground">From</span>
                    <span className="text-sm font-medium">
                      <CountryFlag country={heritage(profile)} /> {heritage(profile)}
                    </span>
                  </div>
                )}
                <div className="flex items-center space-x-1 mt-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {new Date(profile.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long' })}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {profile.is_mentor && (
                <Badge className="bg-[var(--terracotta)] text-white flex items-center space-x-1">
                  <Star className="h-3 w-3" />
                  <span>Mentor</span>
                </Badge>
              )}
              {profile.is_seeking_mentorship && (
                <Badge variant="outline" >
                  <Target className="h-3 w-3 mr-1" />
                  Seeking mentorship
                </Badge>
              )}
              {!editing && profile.is_public_profile && (
                <Button asChild variant="outline">
                  <Link href={`/profile/${profile.id}`}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View public profile
                  </Link>
                </Button>
              )}
              <Button
                onClick={editing ? handleCancel : () => setEditing(true)}
                variant={editing ? "outline" : "default"}
                className={editing ? "" : "bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white"}
              >
                {editing ? (
                  <>
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit profile
                  </>
                )}
              </Button>
              {editing && (
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {photos && (
        <div className="mb-8">
          <PhotoGallery
            editable
            photos={photos}
            ownerId={profile.id}
            ownerName={displayName(profile)}
            onChange={(update) => setPhotos((current) => update(current ?? []))}
          />
        </div>
      )}

      {/* Profile Content */}
      <Tabs defaultValue="about" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="about">About</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="connections">Network</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="about" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {editing ? (
                <>
                <Textarea
                  placeholder="Tell us about yourself..."
                  value={editedProfile.bio || ''}
                  onChange={(e) => setEditedProfile({ ...editedProfile, bio: e.target.value })}
                  rows={4}
                />
                <BioHelper
                  onPickBio={(bio) => setEditedProfile((prev) => ({ ...prev, bio }))}
                  onAddInterest={(i) =>
                    setEditedProfile((prev) => ({ ...prev, interests: Array.from(new Set([...(prev.interests ?? []), i])) }))
                  }
                  onAddSkill={(sk) =>
                    setEditedProfile((prev) => ({ ...prev, skills: Array.from(new Set([...(prev.skills ?? []), sk])) }))
                  }
                />
                </>
              ) : (
                <p className="text-[var(--clay-600)]">{profile.bio}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contact information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <Input value={profile.email} disabled />
                </div>
                <div>
                  <label className="text-sm font-medium">Location</label>
                  {editing ? (
                    <Input
                      value={editedProfile.location || ''}
                      onChange={(e) => setEditedProfile({ ...editedProfile, location: e.target.value })}
                      placeholder="City"
                    />
                  ) : (
                    <Input value={profile.location ?? ''} placeholder="Not added yet" disabled />
                  )}
                </div>
                <div>
                  <label htmlFor="profile-country" className="text-sm font-medium">Country you live in</label>
                  {editing ? (
                    <CountryPicker
                      id="profile-country"
                      value={editedProfile.country || ''}
                      onChange={(value) => setEditedProfile({ ...editedProfile, country: value || null })}
                      countries={RESIDENCE_COUNTRIES}
                      placeholder="Select country"
                      allowClear
                    />
                  ) : (
                    <Input value={profile.country ?? ''} placeholder="Not added yet" disabled />
                  )}
                  <ResidenceWarning country={editing ? editedProfile.country : profile.country} />
                </div>
                <div>
                  <span className="text-sm font-medium">Mobile number</span>
                  <div className="flex items-center gap-3 h-10">
                    <span className="text-sm text-muted-foreground">
                      {trust?.phone ? `${trust.phone} · verified, only you can see it` : 'Not verified yet'}
                    </span>
                    {trust?.phone_available && (
                      <Link href="/verify-phone" className="text-sm text-[var(--terracotta)] underline">
                        {trust.phone ? 'Change' : 'Verify to post'}
                      </Link>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="profile-heritage" className="text-sm font-medium">Country of origin</label>
                  {editing ? (
                    <CountryPicker
                      id="profile-heritage"
                      value={editedProfile.heritage_countries?.[0] ?? ''}
                      onChange={(value) =>
                        setEditedProfile({
                          ...editedProfile,
                          // The first entry is the primary country of origin; keep any others.
                          heritage_countries: value
                            ? [value, ...(editedProfile.heritage_countries ?? []).slice(1).filter((c) => c !== value)]
                            : (editedProfile.heritage_countries ?? []).slice(1),
                        })
                      }
                      countries={ORIGIN_COUNTRIES}
                      placeholder="Select country"
                      allowClear
                    />
                  ) : (
                    <Input value={heritage(profile) ?? ''} placeholder="Not added yet" disabled />
                  )}
                </div>
                <div>
                  <label htmlFor="profile-gender" className="text-sm font-medium">Gender <span className="text-muted-foreground font-normal">(optional)</span></label>
                  {editing ? (
                    <>
                      <select
                        id="profile-gender"
                        value={editedProfile.gender ?? ''}
                        onChange={(e) =>
                          setEditedProfile({ ...editedProfile, gender: (e.target.value || null) as Gender | null })
                        }
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs md:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">Prefer not to say</option>
                        {GENDER_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-muted-foreground">Only signed-in members can see this.</p>
                      {editedProfile.gender === 'self_described' && (
                        <Input
                          aria-label="Describe your gender"
                          className="mt-2"
                          maxLength={40}
                          value={editedProfile.gender_description ?? ''}
                          onChange={(e) => setEditedProfile({ ...editedProfile, gender_description: e.target.value })}
                          placeholder="How you describe your gender"
                        />
                      )}
                    </>
                  ) : (
                    <Input value={genderLabel(profile.gender, profile.gender_description) ?? ''} placeholder="Not shared" disabled />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Social links</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {editing ? (
                    <>
                      <Input
                        placeholder="LinkedIn URL"
                        value={editedProfile.linkedin_url || ''}
                        onChange={(e) => setEditedProfile({ ...editedProfile, linkedin_url: e.target.value })}
                      />
                      <Input
                        placeholder="Twitter URL"
                        value={editedProfile.twitter_url || ''}
                        onChange={(e) => setEditedProfile({ ...editedProfile, twitter_url: e.target.value })}
                      />
                      <Input
                        placeholder="Website URL"
                        value={editedProfile.website_url || ''}
                        onChange={(e) => setEditedProfile({ ...editedProfile, website_url: e.target.value })}
                      />
                    </>
                  ) : (
                    <>
                      {profile.linkedin_url && (
                        <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center text-[var(--terracotta)] hover:underline">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          LinkedIn
                        </a>
                      )}
                      {profile.twitter_url && (
                        <a href={profile.twitter_url} target="_blank" rel="noopener noreferrer" className="flex items-center text-[var(--terracotta)] hover:underline">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Twitter
                        </a>
                      )}
                      {profile.website_url && (
                        <a href={profile.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center text-[var(--terracotta)] hover:underline">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Website
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="experience" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Professional experience</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Current position</label>
                {editing ? (
                  <Input
                    value={editedProfile.profession || ''}
                    onChange={(e) => setEditedProfile({ ...editedProfile, profession: e.target.value })}
                    placeholder="Your job title"
                  />
                ) : (
                  <Input value={profile.profession ?? ''} disabled />
                )}
              </div>
              <div>
                <label className="text-sm font-medium">Company</label>
                {editing ? (
                  <Input
                    value={editedProfile.company || ''}
                    onChange={(e) => setEditedProfile({ ...editedProfile, company: e.target.value })}
                    placeholder="Your company"
                  />
                ) : (
                  <Input value={profile.company ?? ''} disabled />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Education</CardTitle>
            </CardHeader>
            <CardContent>
              {editing ? (
                <Input
                  value={editedProfile.education || ''}
                  onChange={(e) => setEditedProfile({ ...editedProfile, education: e.target.value })}
                  placeholder="Your education background"
                />
              ) : (
                <p className="text-[var(--clay-600)]">{profile.education}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="skills" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Skills & Expertise</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(editing ? editedProfile.skills : profile.skills)?.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-2">
                    {skill}
                    {editing && (
                      <button
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </Badge>
                ))}
              </div>
              {editing && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        addSkill(e.currentTarget.value)
                        e.currentTarget.value = ''
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={(e) => {
                      const input = e.currentTarget.previousElementSibling as HTMLInputElement
                      addSkill(input.value)
                      input.value = ''
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Languages</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.languages?.map((language, index) => (
                  <Badge key={index} variant="outline">
                    {language}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.interests?.map((interest, index) => (
                  <Badge key={index} variant="outline">
                    {interest}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="connections" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Mentorship</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Available as mentor</h3>
                  <p className="text-sm text-[var(--clay-500)]">Help others in the diaspora community</p>
                </div>
                <Badge className={profile.is_mentor ? "bg-[var(--terracotta)] text-white" : "bg-[var(--clay-200)] text-[var(--clay-600)]"}>
                  {profile.is_mentor ? "Active mentor" : "Not available"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Seeking mentorship</h3>
                  <p className="text-sm text-[var(--clay-500)]">Looking for guidance and support</p>
                </div>
                <Badge className={profile.is_seeking_mentorship ? "bg-[var(--indigo)] text-white" : "bg-[var(--clay-200)] text-[var(--clay-600)]"}>
                  {profile.is_seeking_mentorship ? "Seeking" : "Not seeking"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Community stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.connection_count}</div>
                  <div className="text-sm text-[var(--clay-500)]">Connections</div>
                </div>
                <div>
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.posts_count}</div>
                  <div className="text-sm text-[var(--clay-500)]">Posts</div>
                </div>
                <div>
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.events_attended}</div>
                  <div className="text-sm text-[var(--clay-500)]">Events</div>
                </div>
                <div>
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{monthsSince(profile.created_at)}</div>
                  <div className="text-sm text-[var(--clay-500)]">Months</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="h-5 w-5" />
                <span>Privacy settings</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Public profile</h3>
                  <p className="text-sm text-muted-foreground">Anyone can find and view your profile, including people who aren&apos;t signed in and search engines. Turn off to hide it from everyone but you. Your email and phone are never shown.</p>
                </div>
                <Switch
                  checked={editing ? editedProfile.is_public_profile : profile.is_public_profile}
                  onCheckedChange={(checked) => editing && setEditedProfile({ ...editedProfile, is_public_profile: checked })}
                  disabled={!editing}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Available as mentor</h3>
                  <p className="text-sm text-muted-foreground">Allow other members to request mentorship from you</p>
                </div>
                <Switch
                  checked={editing ? editedProfile.is_mentor : profile.is_mentor}
                  onCheckedChange={(checked) => editing && setEditedProfile({ ...editedProfile, is_mentor: checked })}
                  disabled={!editing}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">Seeking mentorship</h3>
                  <p className="text-sm text-muted-foreground">Let mentors know you&apos;re looking for guidance</p>
                </div>
                <Switch
                  checked={editing ? editedProfile.is_seeking_mentorship : profile.is_seeking_mentorship}
                  onCheckedChange={(checked) => editing && setEditedProfile({ ...editedProfile, is_seeking_mentorship: checked })}
                  disabled={!editing}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Heart className="h-5 w-5" />
                <span>Community engagement</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="p-4 rounded-lg bg-[var(--clay-100)]">
                  <Users className="h-6 w-6 mx-auto mb-2 text-[var(--clay-500)]" />
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.connection_count}</div>
                  <div className="text-sm text-muted-foreground">Connections</div>
                </div>
                <div className="p-4 rounded-lg bg-[var(--clay-100)]">
                  <MessageCircle className="h-6 w-6 mx-auto mb-2 text-[var(--clay-500)]" />
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.posts_count}</div>
                  <div className="text-sm text-muted-foreground">Posts</div>
                </div>
                <div className="p-4 rounded-lg bg-[var(--clay-100)]">
                  <Calendar className="h-6 w-6 mx-auto mb-2 text-[var(--clay-500)]" />
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">{profile.events_attended}</div>
                  <div className="text-sm text-muted-foreground">Events</div>
                </div>
                <div className="p-4 rounded-lg bg-[var(--clay-100)]">
                  <Award className="h-6 w-6 mx-auto mb-2 text-[var(--clay-500)]" />
                  <div className="text-2xl font-medium tabular-nums text-[var(--clay)]">
                    {monthsSince(profile.created_at)}
                  </div>
                  <div className="text-sm text-muted-foreground">Months</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <AccountDataCard />
        </TabsContent>
      </Tabs>
    </div>
  )
}
