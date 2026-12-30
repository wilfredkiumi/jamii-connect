import type { Metadata } from 'next'
import { CityShops, cityMetadata } from '../city-shops'

// Saved after the first visit. It has its own address, not ?type=butcher, because
// a page that reads the query string can't be saved.
export const revalidate = 86400

interface CityButchersPageProps {
  params: Promise<{ city: string }>
}

export async function generateStaticParams() {
  return []
}

// The same details as the town's page, which is its canonical address.
export async function generateMetadata({ params }: CityButchersPageProps): Promise<Metadata> {
  return cityMetadata((await params).city)
}

export default async function CityButchersPage({ params }: CityButchersPageProps) {
  return <CityShops slug={(await params).city} type="butcher" />
}
