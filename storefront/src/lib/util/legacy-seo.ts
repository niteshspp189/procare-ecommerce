/**
 * Legacy WordPress / WooCommerce URL resolution for Search Console 404 cleanup.
 * Maps obsolete product/category/static paths to their new Medusa storefront routes
 * (301 permanent redirect) and marks removed media/taxonomy/WP endpoints as 410 Gone.
 */

export const LEGACY_EXACT_REDIRECTS: Record<string, string> = {
  // Legacy static & archive pages
  "/about": "/our-story",
  "/about-us": "/our-story",
  "/contact-us": "/contact",
  "/all-products": "/shop",
  "/shopping-cart": "/cart",
  "/category/blog": "/blog",
  "/category/shoe-care": "/categories/shoe-care",
  "/products/know-your-leather": "/our-story",
  "/products/product-usage-videos": "/our-story",

  // Legacy WooCommerce categories
  "/product-category": "/shop",
  "/product-category/foot-care": "/categories/foot-care",
  "/product-category/foot-care/mancurepedicure-accessories": "/categories/nails-foot-care",
  "/product-category/insoles": "/categories/insoles",
  "/product-category/insoles/insoles-by-shoe-type/walking-shoes": "/categories/insoles",
  "/product-category/shoe-care": "/categories/shoe-care",
  "/product-category/shoe-care-accessories": "/categories/accessories",
  "/product-category/shoe-care-accessories/shoe-brushes": "/categories/brushes",
  "/product-category/shoe-care-accessories/shoe-horn": "/categories/accessories",
  "/product-category/shoe-care/protect-your-shoes": "/categories/protectors",
  "/product-category/shoe-care/regular-care": "/categories/shoe-care",
  "/product-category/shoe-care/renew-your-shoes": "/categories/shoe-care",
  "/product-category/shoe-care/shoe-care-kit": "/categories/shoe-care",
  "/product-category/shoe-care/suede-leather-care": "/categories/shoe-care",

  // Legacy WooCommerce products -> current Medusa handles (or closest category/shop)
  "/product/2-in-1-nubuck-cleaner": "/products/pro-suede-2in1",
  "/product/loving-my-bag": "/products/loving-my-bag-kit",
  "/product/men-wooden-shoe-trees-with-spiral": "/products/pro-accessories-men-shoe-tree-with-spiral",
  "/product/premium-shoe-care-kit": "/products/premium-shoe-care-kit",
  "/product/pro-accessories-gloss-brush": "/products/pro-gloss-brush",
  "/product/pro-accessories-men-premium-shoe-tree": "/products/pro-premium-shoe-tree",
  "/product/pro-active-cycling-insoles": "/products/pro-insoles-active-cycling",
  "/product/pro-care-creme-luxe": "/products/pro-gold-care-leather-moisturizer",
  "/product/pro-care-sneaker-sports-shoe-care-kit": "/products/pro-gold-sports-sneaker-cleaning-kit",
  "/product/pro-care-spray-on-wax": "/products/pro-gold-shine-self-shine",
  "/product/pro-clean-cleaning-shampoo": "/products/pro-gold-clean-power-cleaning-shampoo",
  "/product/pro-clean-combo-clean-care-mousse": "/products/pro-clean-easy-care-combo-pack-neutral",
  "/product/pro-clean-perfect-clean-gel": "/products/pro-clean-perfect-clean-gel-50ml-neutral",
  "/product/pro-clean-suede-nubuck-foam-cleaner": "/products/pro-gold-foam-cleaner",
  "/product/pro-color-shoe-cream-with-applicator": "/products/pro-gold-color-shoe-cream-with-applicator",
  "/product/pro-color-shoe-polish-cream": "/products/pro-gold-color-shoe-cream",
  "/product/pro-complete-leather-shoe-care-combo": "/products/premium-shoe-care-kit",
  "/product/pro-essentials-magic-pedi-green": "/products/pro-essentials-magic-pedi-roller",
  "/product/pro-essentials-nail-clipper": "/products/pro-essentials-nail-clipper-turqouise",
  "/product/pro-fresh-shoe-deo": "/products/pro-gold-shoe-deo",
  "/product/pro-insoles-ease-memory-foam": "/products/pro-insoles-ease-memory-foam",
  "/product/pro-insoles-ease-soft-comfort": "/products/pro-insoles-ease-soft",
  "/product/pro-insoles-gel-comfort-air-walk": "/products/pro-comfort-air-walk-gel-insoles",
  "/product/pro-insoles-gel-comfort-foot-bed": "/products/pro-comfort-gel-insoles",
  "/product/pro-leather-shoe-care-kit-medium": "/products/premium-shoe-care-kit",
  "/product/pro-manicure-kit": "/categories/nails-foot-care",
  "/product/pro-microfiber-cloth": "/categories/accessories",
  "/product/pro-premium-shoe-care-kit-medium": "/products/premium-shoe-care-kit",
  "/product/pro-quick-sneaker-combo": "/products/pro-gold-sneaker-cleaning-kit-shampoo-mini-brush",
  "/product/pro-renew-multi-color-renew-lotion": "/products/pro-suede-and-nubuck-renovator-spray",
  "/product/pro-shine-quick-shine": "/products/pro-gold-shine-instant-shine",
  "/product/pro-shine-self-shine": "/products/pro-gold-shine-self-shine",
  "/product/pro-shoe-water-proof-and-shine-combo": "/products/pro-hydroshield",
  "/product/pro-suede-champion-kit": "/products/suede-n-nubuck-shoe-care-kit",
  "/product/pro-suede-cleaning-kit": "/products/suede-n-nubuck-shoe-care-kit",
  "/product/propedicure-kit": "/categories/nails-foot-care",
  "/product/shoe-care-easy-combo-piece": "/products/pro-clean-easy-care-combo-pack-neutral",
  "/product/shoe-cream-blue-neutral-pack-of-2": "/products/pro-gold-color-shoe-cream",
  "/product/shoe-suede-spray-brush-pack-of-2": "/products/suede-n-nubuck-shoe-care-kit",
  "/product/sneaker-cleaning-wipes-i-pack-of-20": "/products/pro-gold-sneaker-wipes-pack-of-30",
  "/product/suede-n-nubuck-shoe-care-kit": "/products/suede-n-nubuck-shoe-care-kit",
}

const LEGACY_GONE_EXACT = new Set([
  "/5-ways-to-sneaker-cleaning-sun-protection",
  "/a-super-protecter-for-your-shoes",
  "/extend-life-of-shoes-with-shoe-polish-kit",
  "/guide-to-choose-right-suede-shoe-cleaner",
  "/pro-care-suede-and-nubuck-care-right-choice",
  "/reasons-shoe-insoles-can-improve-your-life",
  "/shoe-care-companies-in-india",
  "/shoe-care-products-always-harmful-to-skin",
  "/shoe-care-secrets-to-make-your-shoes-new",
  "/shoe-polish-cream-essential-guide-to-choose",
  "/shoe-polish-guide-for-all-season-shine",
  "/white-shoe-polish-hacks-removing-stains",
  "/why-should-you-invest-in-a-shoe-brush",
  "/eco-friendly-sneaker-shoe-protector-impact",
  "/how-to-use-a-suede-shoe-cleaner-correctly",
  "/5-things-on-shoe-cleaning-shampoo",
  "/is-white-shoe-polish-the-right-choice",
  "/last-suede-shoe-cleaner-you-will-ever-buy",
])

const LEGACY_GONE_PREFIXES = [
  "/media/mp4/",
  "/assets/video/",
  "/assets/mp4/",
  "/assets/content/",
  "/static/uploads/v/",
  "/content/stream/",
  "/resource/video_files/",
  "/v/media/",
  "/public/video/",
  "/upload/media/video/",
  "/player",
  "/wp-admin",
  "/wp-login.php",
  "/wp-content/",
  "/tag/",
  "/product-tag/",
  "/choose-size/",
  "/colors-available/",
  "/fragrance/",
  "/size/",
  "/author/",
]

export function normalizeLegacyPath(pathname: string): string {
  if (!pathname || pathname === "/") return "/"
  return pathname.replace(/\/+$/, "") || "/"
}

export function resolveLegacyRedirect(pathname: string): string | null {
  const clean = normalizeLegacyPath(pathname.toLowerCase())

  if (LEGACY_EXACT_REDIRECTS[clean]) {
    return LEGACY_EXACT_REDIRECTS[clean]
  }

  // Handle paginated legacy archives like /all-products/page/2/ or /product-category/shoe-care/page/2/
  if (clean.startsWith("/all-products/")) {
    return "/shop"
  }
  if (clean.startsWith("/product-category/")) {
    const basePart = clean.replace(/\/page\/\d+$/, "")
    if (LEGACY_EXACT_REDIRECTS[basePart]) {
      return LEGACY_EXACT_REDIRECTS[basePart]
    }
    return "/shop"
  }
  if (clean.startsWith("/product/")) {
    return "/shop"
  }

  return null
}

export function isLegacyGone(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  const clean = normalizeLegacyPath(lower)

  if (clean.endsWith("/feed") || lower.endsWith("/feed/")) {
    return true
  }
  if (LEGACY_GONE_EXACT.has(clean)) {
    return true
  }
  return LEGACY_GONE_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(prefix)
  )
}
