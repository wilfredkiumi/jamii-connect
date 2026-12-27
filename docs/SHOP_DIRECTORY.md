# African shop directory

`/services/african-shops` lists African and Caribbean food shops, with a page per town. A page can hold three kinds of shop:

| Section | Where it comes from | Checked? |
| --- | --- | --- |
| Shops we recommend | `src/lib/shop-picks.ts` | Vouched for by the Join Jamii team |
| Member listings | `services` rows in "Shops & Groceries" | Run by a member |
| More shops in … | `directory_shops` table | No. Public place data and members' suggestions, and the page says so |

## Where the data came from

Migration 017 loads 440 UK shops from the Overture Maps places data, release 2026-12-16.0 (CDLA-Permissive-2.0, with some records from Foursquare under Apache 2.0). Google Maps wasn't used, because its terms don't allow storing its listings. Shops were matched by name and category, then checked by eye. Homes, online-only sellers and mobile numbers were left out. Nobody has rung the shops, so some will have closed or moved.

The first load matched on names, so it missed shops whose name doesn't say African or Caribbean, such as CC Continental in Leeds. Names like "Continental" or "International" can't be added in bulk, because many are Polish or South Asian shops. Migration 018 adds the ones confirmed so far.

Keep the Overture credit on any page that shows this data.

## Dropdowns and new countries

The Country, Town and Type dropdowns send people to a town's own page, for example `/services/african-shops/london?type=butcher`. Countries and towns come from `SHOP_CITIES` in `src/lib/shops.ts` plus every town in `directory_shops`, so loading shops for a new country adds it to the dropdowns without a code change. If a town name is already used in another country, the newer page gets the country in its address (`birmingham-united-states`).

## Claiming a shop

1. A signed-in member opens "Claim this shop" and sends their role, phone number, a way to check, and a description. A member can have three claims waiting.
2. Admins get a notification and review it at `/admin/shops`. Call the shop on its **published** number, not the number in the claim.
3. Approving creates a normal listing owned by the member (edited in My listings), marks the directory row `claimed`, and turns down other waiting claims on that shop. Turning a claim down needs a note, which the member sees.

An approved owner skips the usual rules on who can list, because an admin has checked them.

## Suggesting a shop

Members suggest a missing shop at `/services/african-shops/suggest`, up to ten waiting at a time. A shop already listed at the same postcode is refused with a link to its page. Admins check suggestions at `/admin/shops`, correct the details, choose the town page it shows on (London for a shop in Enfield), and add it or turn it down with a note.

## Taking a shop down

Search for it at `/admin/shops` and choose Hide. If the owner deletes their listing or account, the shop doesn't come back by itself; use Put back.

## Deploying

Run `017_shop_directory.sql` and `019_shop_suggestions.sql` before deploying the code that reads them. `018_more_shops.sql` only adds shops, so it can run at any time. All are safe to run twice. Without 017 the pages still load, but show only recommended and member shops.
