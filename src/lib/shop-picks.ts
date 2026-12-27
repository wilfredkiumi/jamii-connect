/**
 * Shops Join Jamii recommends, shown beside the ones members list themselves.
 * Add a shop only when someone on the team knows it, and check the name and
 * address against the shop's own site. Remove it once the shop lists itself.
 */
export interface ShopPick {
  name: string;
  /** Full address. The town in it decides which city page shows the shop. */
  location: string;
  country: string;
  website: string;
  description: string;
  /** What to go there for. */
  goodFor: ['beef', 'goat', 'fish', 'white maize', 'cereals', 'beans', 'pumpkin leaves', 'sweet potatoes'],
}

export const SHOP_PICKS: ShopPick[] = [
  {
    // Address checked on 27 December 2026.
    name: 'Mwanaka Fresh Farm Foods',
    location: '19-20 Vicarage Place, Walsall, WS1 3NA',
    country: 'United Kingdom',
    website: 'https://mwanakafreshfarmfoods.com/',
    description:
      'A farm shop and butchery with food that tastes just like home. It grows its own white maize in the UK, and it is popular with Zimbabweans. Where you find Zimbabweans, you find good meat for a braai or nyama choma.',
    goodFor: ['beef', 'goat', 'fish', 'white maize', 'cereals', 'beans', 'pumpkin leaves', 'sweet potatoes'],
  },
];
