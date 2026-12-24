/**
 * Canonical list of diaspora communities surfaced across the platform.
 *
 * Used by the landing-page CommunityStrip, the /communities directory, and the
 * per-community pages. The `slug` is the URL segment used in /communities/[country];
 * `heritage` is the value stored in profiles.heritage_countries and profiles.country
 * that should be matched when filtering members for a community page.
 */
export interface Community {
  name: string
  slug: string
  flag: string
  /** Country code of the flag drawing in public/flags. Windows shows flag emoji as letters. */
  flagCode: string
  /** Country names (as stored in profiles.country / heritage_countries) to match. */
  heritage: string[]
  blurb: string
}

export const communities: Community[] = [
  {
    name: 'Nigerian',
    slug: 'nigerian',
    flag: '🇳🇬',
    flagCode: 'NG',
    heritage: ['Nigeria'],
    blurb: 'The largest diaspora community on Join Jamii — from Lagos to London, Houston to Toronto.',
  },
  {
    name: 'Kenyan',
    slug: 'kenyan',
    flag: '🇰🇪',
    flagCode: 'KE',
    heritage: ['Kenya'],
    blurb: 'From Nairobi to the world — Kenyans connecting across the UK, US, and beyond.',
  },
  {
    name: 'Caribbean',
    slug: 'caribbean',
    flag: '🇯🇲',
    flagCode: 'JM',
    heritage: ['Jamaica', 'Trinidad and Tobago', 'Barbados', 'Guyana', 'Bahamas', 'Saint Lucia', 'Grenada', 'Antigua and Barbuda', 'Dominica', 'Saint Vincent and the Grenadines', 'Saint Kitts and Nevis'],
    blurb: 'The wider Caribbean family — Jamaican, Trinidadian, Bajan, Guyanese, and every island in between.',
  },
  {
    name: 'Ghanaian',
    slug: 'ghanaian',
    flag: '🇬🇭',
    flagCode: 'GH',
    heritage: ['Ghana'],
    blurb: 'From Accra to the diaspora — Ghanaians building, working, and celebrating together.',
  },
  {
    name: 'Somali',
    slug: 'somali',
    flag: '🇸🇴',
    flagCode: 'SO',
    heritage: ['Somalia'],
    blurb: 'A global Somali community — from Mogadishu to Minneapolis, Nairobi to London.',
  },
  {
    name: 'South African',
    slug: 'south-african',
    flag: '🇿🇦',
    flagCode: 'ZA',
    heritage: ['South Africa'],
    blurb: 'Mzansi in the diaspora — South Africans connecting across the world.',
  },
  {
    name: 'Zimbabwean',
    slug: 'zimbabwean',
    flag: '🇿🇼',
    flagCode: 'ZW',
    heritage: ['Zimbabwe'],
    blurb: 'From Harare and Bulawayo to the UK, Australia, and South Africa — the Zimbabwean diaspora.',
  },
  {
    name: 'Ugandan',
    slug: 'ugandan',
    flag: '🇺🇬',
    flagCode: 'UG',
    heritage: ['Uganda'],
    blurb: 'The Pearl of Africa in the diaspora — Ugandans connecting, working, and thriving.',
  },
  {
    name: 'Ethiopian',
    slug: 'ethiopian',
    flag: '🇪🇹',
    flagCode: 'ET',
    heritage: ['Ethiopia'],
    blurb: 'From Addis to the world — Ethiopians building community across the diaspora.',
  },
  {
    name: 'Tanzanian',
    slug: 'tanzanian',
    flag: '🇹🇿',
    flagCode: 'TZ',
    heritage: ['Tanzania'],
    blurb: 'From Dar es Salaam and Arusha to the diaspora — Tanzanians staying connected.',
  },
  {
    name: 'Sierra Leonean',
    slug: 'sierra-leonean',
    flag: '🇸🇱',
    flagCode: 'SL',
    heritage: ['Sierra Leone'],
    blurb: 'From Freetown to the world — Sierra Leoneans keeping the Salone spirit alive.',
  },
  {
    name: 'Congolese',
    slug: 'congolese',
    flag: '🇨🇩',
    flagCode: 'CD',
    heritage: ['DR Congo', 'Democratic Republic of the Congo', 'Congo', 'Republic of the Congo'],
    blurb: 'From Kinshasa and Brazzaville to the diaspora — the Congolese community worldwide.',
  },
]

export function getCommunityBySlug(slug: string): Community | undefined {
  // Normalise: decode %20, replace hyphens with spaces, lowercase compare.
  const normalised = slug.toLowerCase().replace(/-/g, ' ')
  return communities.find(
    (c) => c.slug === slug.toLowerCase() || c.name.toLowerCase() === normalised
  )
}
