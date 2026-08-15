# Toyistry

Toy store storefront + admin, built on Next.js 16, MongoDB (Mongoose) and Tailwind v4.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Seeding the catalogue

A fresh database has no products, so the storefront will look empty. Seed a
starter toy catalogue (12 products across all six categories, plus reviews):

```bash
npm run seed
```

The seed is idempotent — products are matched by slug and upserted, and each
product's reviews are cleared before re-inserting, so re-running it never
duplicates anything. It does not touch products you add through the admin.

## Brand & design system

- Wordmark: `public/brand/logo-ink.png` (header), `logo-white.png` (dark panels),
  `logo-brown.png` (the original supplied artwork, kept as an alternate).
- Social/OG card: `public/brand/og.png` · favicon: `src/app/icon.svg`
- Palette: defined once in `src/app/globals.css`. Semantic names (`coral`, `sun`,
  `mint`, `sky`, `grape`, `cream`) are used by the redesigned storefront; the
  built-in `zinc`/`slate`/`neutral`, `stone`, `amber` and `orange` scales are
  redefined in the same block so pages that weren't hand-rebuilt (checkout,
  account, admin) inherit the brand automatically. Coral is the primary action
  colour, ink navy is type and dark panels.
- Fonts: Baloo 2 (display/headings), Plus Jakarta Sans (body).
- Shared utilities in `globals.css`: `.sticker`, `.lift`, `.animate-ticker`,
  `.animate-float`.

## Storefront structure

The homepage is composed from `src/components/home/*`:

| Section | Component | Purpose |
| --- | --- | --- |
| Hero | `HeroBanner` | Split editorial hero, still driven by the admin Banners manager |
| Trust strip | `page.tsx` | Reassurance directly under the hero |
| Shop by age | `home/ShopByAge` | Age is the primary way parents shop; links to `/products?age=` |
| Best sellers | `home/ProductRail` | Fetches by tag, quick-add on every card |
| Dual promo | `page.tsx` | Price hook + gifting hook |
| Categories | `home/CategoryBento` | Bento grid, not a uniform tile row |
| Gift finder | `home/GiftFinder` | Age + type + budget → a real filtered `/products` query |
| New this week | `home/ProductRail` | Horizontal rail |
| Why parents | `home/WhyParents` | Objection handling |
| Reviews | `home/ReviewsWall` | Social proof + rating summary |
| Offer | `home/OfferBand` | Renders the merchant's featured coupon, hidden when none exists |

Shop filters live in the URL (`?age=&category=&min=&max=`), so the gift finder,
nav links and shared links all resolve to the same view.

## Categories

Product categories live in one place, `src/lib/data.ts` (`categories`), and are
mirrored by the `enum` on `src/models/Product.ts` and the union in
`src/lib/types.ts`. Add a category in all three when extending the shop.

## Environment

Copy `.env.example` to `.env.local` and fill in your own values. Note that the
`MONGODB_URI` must point at a **separate database** from any other store you
run on the same cluster (this project uses `/toyistry`).
