'use client'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CountryFlag } from '@/components/ui/country-flag'

/**
 * A country dropdown. Keeps a value that isn't in the list (older profiles
 * were saved with other spellings) so editing never silently drops it.
 */
export function CountryPicker({
  id,
  value,
  onChange,
  countries,
  placeholder = 'Select country',
  allowClear = false,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  countries: readonly string[]
  placeholder?: string
  /** Adds a first option that clears the choice. */
  allowClear?: boolean
}) {
  const options = value && !countries.includes(value) ? [value, ...countries] : countries
  return (
    <Select value={value || (allowClear ? '__none' : '')} onValueChange={(v) => onChange(v === '__none' ? '' : v)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {allowClear && <SelectItem value="__none">{placeholder}</SelectItem>}
        {options.map((country) => (
          <SelectItem key={country} value={country}>
            <CountryFlag country={country} /> {country}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
