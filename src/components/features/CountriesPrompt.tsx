'use client'

import { useState } from 'react'
import { Globe, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CountryPicker } from '@/components/features/CountryPicker'
import { updateUserProfile } from '@/lib/api/client'
import { ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES } from '@/lib/pending-countries'
import type { Profile } from '@/types/database'

/**
 * Asks members who haven't said where they live or where they're from, in two
 * taps, so suggestions can put their countrymen nearby first. Hidden once both
 * are set.
 */
export function CountriesPrompt({ profile, onSaved }: { profile: Profile; onSaved: (profile: Profile) => void }) {
  const hasHeritage = Boolean(profile.heritage_countries?.length)
  const [country, setCountry] = useState(profile.country ?? '')
  const [heritage, setHeritage] = useState(profile.heritage_countries?.[0] ?? '')
  const [saving, setSaving] = useState(false)

  if (profile.country && hasHeritage) return null

  const save = async () => {
    setSaving(true)
    const updates: Record<string, unknown> = {}
    if (country && !profile.country) updates.country = country
    if (heritage && !hasHeritage) updates.heritage_countries = [heritage]
    const { data, error } = await updateUserProfile<Profile>(updates)
    setSaving(false)
    if (error || !data) {
      toast.error(error?.message ?? 'Could not save. Please try again.')
      return
    }
    toast.success('Saved. Showing people like you first.')
    onSaved(data)
  }

  return (
    <Card className="mb-6 border-[var(--terracotta)]/30 bg-[var(--terracotta)]/5">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Globe className="h-5 w-5 mt-0.5 text-[var(--terracotta)] shrink-0" />
          <div>
            <p className="font-medium">Find your people</p>
            <p className="text-sm text-muted-foreground">
              Tell us where you live and where you&apos;re from, and we&apos;ll show you people who share both first.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3">
          {!profile.country && (
            <CountryPicker value={country} onChange={setCountry} countries={RESIDENCE_COUNTRIES} placeholder="Where do you live?" />
          )}
          {!hasHeritage && (
            <CountryPicker value={heritage} onChange={setHeritage} countries={ORIGIN_COUNTRIES} placeholder="Where are you from?" />
          )}
          <Button
            onClick={save}
            disabled={saving || (!country && !heritage) || (country === (profile.country ?? '') && heritage === (profile.heritage_countries?.[0] ?? ''))}
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
