'use client'

import { useState } from 'react'
import Form from 'next/form'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { ShopType } from '@/lib/shops'

export interface TownOption {
  slug: string
  name: string
  country: string
  count: number
}

const SELECT =
  'h-12 w-full rounded-md border border-[var(--border)] bg-white px-3 text-base text-[var(--clay)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terracotta)] dark:bg-[var(--clay-800)] dark:text-[var(--clay-50)]'

/** Country, town and shop type. Sends people to the town's own page. */
export function ShopFilters({
  towns,
  country: initialCountry,
  town: initialTown = '',
  type = 'all',
}: {
  towns: TownOption[]
  country: string
  town?: string
  type?: ShopType
}) {
  const [country, setCountry] = useState(initialCountry)
  const [town, setTown] = useState(initialTown)
  const countries = [...new Set(towns.map((t) => t.country))]

  return (
    <Form
      action="/services/african-shops"
      aria-label="Find a shop"
      className="mt-8 grid gap-4 rounded-lg bg-[var(--sand)] p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end dark:bg-[var(--clay-900)]"
    >
      <div className="space-y-2">
        <Label htmlFor="shop-country">Country</Label>
        <select
          id="shop-country"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value)
            setTown('')
          }}
          className={SELECT}
        >
          {countries.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="shop-town">Town or city</Label>
        <select
          id="shop-town"
          name="town"
          required
          value={town}
          onChange={(e) => setTown(e.target.value)}
          className={SELECT}
        >
          <option value="">Choose a town</option>
          {towns
            .filter((t) => t.country === country)
            .map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} ({t.count || 'none yet'})
              </option>
            ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="shop-type">Type of shop</Label>
        <select id="shop-type" name="type" defaultValue={type} className={SELECT}>
          <option value="all">All shops</option>
          <option value="butcher">Butchers and meat counters</option>
        </select>
      </div>
      <Button type="submit" className="h-12 self-end bg-[var(--terracotta)] px-6 text-white hover:bg-[var(--terracotta-light)]">
        Show shops
      </Button>
    </Form>
  )
}
