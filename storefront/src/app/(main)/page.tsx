import { Metadata } from "next"
import { listCollections } from "@lib/data/collections"
import { getRegion, listRegions } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BestSellersTabs from "@modules/home/components/best-sellers-tabs"
import CarouselWrapper from "@modules/products/components/related-products/carousel-wrapper"
import ProductCard from "@modules/common/components/product-card"
import Button from "@modules/common/components/button"
import Section from "@modules/layout/components/section"
import DynamicHeroBanner from "@modules/home/components/dynamic-hero-banner"
import YouTubeFacade from "@modules/home/components/youtube-facade"

import FeaturedProducts from "@modules/home/components/featured-products"

import { getShippingThreshold } from "@lib/data/fulfillment"
import { getBanners } from "@lib/data/banners"

export const revalidate = 60


import { getSeoForPath } from "@lib/util/seo"

const homeSeo = getSeoForPath("/")

export const metadata: Metadata = {
  title: homeSeo?.title || "Premium Shoe Care Products & Insoles | PRO Care",
  description:
    homeSeo?.description ||
    "Discover premium shoe care products, sneaker cleaners, leather polish, insoles and foot care essentials from Pro Premium Care.",
  keywords: homeSeo?.keywords
    ? homeSeo.keywords.split(",").map((k) => k.trim())
    : [
        "Premium Shoe Care Products",
        "Shoe Care Products India",
        "Sneaker Cleaning Products",
        "Leather Shoe Polish",
        "Shoe Insoles",
      ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: homeSeo?.title || "Premium Shoe Care Products & Insoles | PRO Care",
    description:
      homeSeo?.description ||
      "Discover premium shoe care products, sneaker cleaners, leather polish, insoles and foot care essentials from Pro Premium Care.",
  },
}

export default async function StagingHome(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params
  
  const [region, productCategories, collectionsData, thresholdData, heroBanners, categoryCards] = await Promise.all([
    getRegion(countryCode),
    listCategories(),
    listCollections({ limit: "100" }),
    getShippingThreshold(),
    getBanners("hero"),
    getBanners("category_card"),
  ])

  const { collections } = collectionsData || { collections: [] }
  const threshold = thresholdData?.threshold ?? 499

  if (!region) {
    const regions = await listRegions()
    const fallbackRegion = regions?.[0]
    if (!fallbackRegion) return null
    return <StagingHome params={Promise.resolve({ countryCode: fallbackRegion.countries?.[0]?.iso_2 || "in" })} />
  }

  // Helper for dynamic category card images
  const getCatCardImg = (handle: string, fallback: string) => {
    const card = categoryCards.find((c) => c.link_url.includes(handle) || c.title.toLowerCase().includes(handle.replace("-", " ")))
    return card?.desktop_image_url || fallback
  }

  // Fetch products for best sellers categories
  const bestSellerHandles = ['shoe-care', 'insoles', 'foot-care', 'accessories']
  const bestSellerCategories = bestSellerHandles
    .map(handle => {
      const category = productCategories.find(c => c.handle === handle)
      if (category && category.handle === 'shoe-care') {
        return { ...category, name: 'Shoe Care' }
      }
      return category
    })
    .filter(Boolean) as any[]

  const initialProducts: Record<string, any[]> = {}
  const categoryProductsResults = await Promise.all(
    bestSellerCategories.map((category) =>
      listProducts({
        regionId: region.id,
        queryParams: {
          category_id: [category.id],
          limit: 12,
        },
      }).then(({ response }) => ({ category, prods: [...(response.products || [])] }))
    )
  )
  for (const { category, prods } of categoryProductsResults) {
    if (category.handle === 'shoe-care') {
      const idx = prods.findIndex(p => p.handle === 'pro-gold-color-shoe-cream-with-applicator')
      if (idx > 0) {
        const [item] = prods.splice(idx, 1)
        prods.unshift(item)
      }
    } else if (category.handle === 'insoles') {
      const idx = prods.findIndex(p => p.handle === 'pro-comfort-air-walk-gel-insoles')
      if (idx > 0) {
        const [item] = prods.splice(idx, 1)
        prods.unshift(item)
      }
    }
    initialProducts[category.id] = prods.slice(0, 4).map((p: any) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      thumbnail: p.thumbnail,
      images: p.images?.slice(0, 2),
      metadata: p.metadata,
      options: p.options,
      categories: p.categories?.slice(0, 1).map((c: any) => ({ id: c.id, name: c.name, handle: c.handle })),
      variants: p.variants?.map((v: any) => ({
        id: v.id,
        title: v.title,
        manage_inventory: v.manage_inventory,
        allow_backorder: v.allow_backorder,
        inventory_quantity: v.inventory_quantity,
        calculated_price: v.calculated_price,
        options: v.options,
      })),
    }))
  }

  const lightCategories = bestSellerCategories.map((c: any) => ({
    id: c.id,
    name: c.name,
    handle: c.handle,
  })) as any[]
  const lightRegion = {
    id: region.id,
    currency_code: region.currency_code,
    countries: region.countries?.slice(0, 1).map((co: any) => ({ iso_2: co.iso_2 })),
  } as any

  const imgBase = '/images/landing-page-images/'
  const firstCategoryProducts = bestSellerCategories.length > 0 ? initialProducts[bestSellerCategories[0].id] || [] : []

  return (
    <div className="font-sans bg-white overflow-x-hidden w-full">
      {/* DYNAMIC HERO BANNER */}
      <DynamicHeroBanner banners={heroBanners} />

      <div className="w-full">
        {/* INTRODUCTION & CATEGORY GRID */}
        <Section 
          subtitle="Crafted for Performance. Designed for Everyday Care."
          title="Innovating Shoe Care for Everyday Ease"
          titleAs="h1"
          className="py-8 sm:py-12"
          fullWidth={true}
        >
          <div className="max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-3.5 w-full mt-6">
            {/* Shoe Care */}
            <div className="flex flex-col group">
              <LocalizedClientLink href="/categories/shoe-care" className="relative block overflow-hidden rounded-[6px] bg-gray-100 aspect-[9/10] shadow-md group-hover:shadow-xl transition-all duration-500">
                <div className="absolute top-3 right-3 bg-[#d8fa00] text-black text-[11px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-lg z-10">
                  UPTO 50% OFF
                </div>
                <img 
                  src={getCatCardImg('shoe-care', imgBase + 'cat-shoecare-new.webp')} 
                  alt="Shoe Care" 
                  width={1000}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
              </LocalizedClientLink>
              <div className="mt-5 flex flex-col items-center text-center">
                <LocalizedClientLink href="/categories/shoe-care">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 tracking-wide uppercase group-hover:text-[#0bb799] transition-colors">Shoe Care</h3>
                </LocalizedClientLink>
              </div>
            </div>

            {/* Insoles */}
            <div className="flex flex-col group">
              <LocalizedClientLink href="/categories/insoles" className="block overflow-hidden rounded-[6px] bg-gray-100 aspect-[9/10] shadow-md group-hover:shadow-xl transition-all duration-500">
                <img 
                  src={getCatCardImg('insoles', imgBase + 'cat-insoles-new.webp')} 
                  alt="Insoles" 
                  width={1000}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
              </LocalizedClientLink>
              <div className="mt-5 flex flex-col items-center text-center">
                <LocalizedClientLink href="/categories/insoles">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 tracking-wide uppercase group-hover:text-[#0bb799] transition-colors">Insoles</h3>
                </LocalizedClientLink>
              </div>
            </div>

            {/* Hand & Foot Care */}
            <div className="flex flex-col group">
              <LocalizedClientLink href="/categories/foot-care" className="block overflow-hidden rounded-[6px] bg-gray-100 aspect-[9/10] shadow-md group-hover:shadow-xl transition-all duration-500">
                <img 
                  src={getCatCardImg('foot-care', imgBase + 'cat-footcare-new.webp')} 
                  alt="Hand & Foot Care" 
                  width={1000}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
              </LocalizedClientLink>
              <div className="mt-5 flex flex-col items-center text-center">
                <LocalizedClientLink href="/categories/foot-care">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 tracking-wide uppercase group-hover:text-[#0bb799] transition-colors">Hand & Foot Care</h3>
                </LocalizedClientLink>
              </div>
            </div>

            {/* Accessories */}
            <div className="flex flex-col group">
              <LocalizedClientLink href="/categories/accessories" className="block overflow-hidden rounded-[6px] bg-gray-100 aspect-[9/10] shadow-md group-hover:shadow-xl transition-all duration-500">
                <img 
                  src={getCatCardImg('accessories', imgBase + 'cat-accessories-new.webp')} 
                  alt="Accessories" 
                  width={1000}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
              </LocalizedClientLink>
              <div className="mt-5 flex flex-col items-center text-center">
                <LocalizedClientLink href="/categories/accessories">
                  <h3 className="text-xl font-bold text-gray-900 mb-3 tracking-wide uppercase group-hover:text-[#0bb799] transition-colors">Accessories</h3>
                </LocalizedClientLink>
              </div>
            </div>
          </div>
        </Section>

        {/* BEST SELLERS SECTION */}
        <Section 
          title="Our Best Sellers" 
          className="bg-slate-50/50"
          innerClassName="!py-4"
        >
          <BestSellersTabs
            categories={lightCategories}
            region={lightRegion}
            initialProducts={initialProducts}
            isStaging={true}
          />
        </Section>

        {/* BRAND PROMISE BANNER */}
        <Section className="bg-[#f0f0f5]" innerClassName="!py-8">
          <div className="text-center">
            <p className="text-sm font-normal text-gray-500 mb-2 uppercase tracking-[0.2em]">European Expertise. Indian Excellence. Trusted Worldwide.</p>
            <h2 className="text-[clamp(28px,5vw,56px)] font-normal leading-tight mb-10 max-w-none mx-auto">Crafting World-Class Care For Every Step</h2>
            <LocalizedClientLink href="/our-story">
              <Button variant="primary" className="px-10">Read More About Us</Button>
            </LocalizedClientLink>
          </div>
        </Section>

        {/* PRODUCT CAROUSEL & MEDIA SECTION */}
        <Section innerClassName="!pt-2 !pb-6">
          <div className="flex flex-col lg:flex-row w-full gap-12 items-center">
            <div className="flex-1 w-full lg:w-1/2 overflow-hidden h-full">
              {firstCategoryProducts.length > 0 ? (
                <CarouselWrapper buttonPosition="top-right">
                  {firstCategoryProducts.map(product => (
                    <div key={product.id} className="w-full sm:w-[440px] snap-start shrink-0 p-2">
                      <ProductCard product={product} region={lightRegion} />
                    </div>
                  ))}
                </CarouselWrapper>
              ) : (
                <div className="flex-1 bg-gray-50 rounded-[24px] p-6 h-[520px] flex items-center justify-center">
                  <span className="text-gray-400">Loading premium products...</span>
                </div>
              )}
            </div>
            <div className="flex-1 w-full lg:w-1/2 bg-black rounded-[32px] h-[520px] overflow-hidden group shadow-2xl relative flex items-center justify-center">
              <YouTubeFacade
                videoId="vGIpohuaV5k"
                title="Meet the PRO Shoe Care Range | Care Is The New Flex"
              />
            </div>
          </div>
        </Section>

        {/* FEATURED COLLECTIONS SECTION (Appears dynamically whenever collections have assigned products) */}
        {collections && collections.length > 0 && (
          <FeaturedProducts collections={collections} region={region} />
        )}

        {/* CUSTOMER REVIEWS CAROUSEL */}
        <Section title="What Our Customers Say" className="bg-white overflow-hidden" innerClassName="!pt-12 !pb-12">
          <div className="w-full relative max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8">
            <CarouselWrapper>
              {[1, 2, 3, 4, 5].map((num) => (
                <div key={num} className="snap-center shrink-0 w-[85vw] sm:w-[60vw] md:w-[45vw] lg:w-[35vw] flex items-center justify-center p-2">
                  <img 
                    src={`/images/landing-page-images/review-${num}.png`} 
                    alt={`Customer Review ${num}`} 
                    width={587}
                    height={275}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto rounded-[16px] shadow-lg border border-gray-100 object-contain"
                  />
                </div>
              ))}
            </CarouselWrapper>
          </div>
        </Section>

        {/* FEATURE ICONS ROW */}
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-12 pt-4 pb-6 px-6 border-t border-gray-100 mt-4 mb-4">
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 text-[#00bda5] bg-slate-50 p-5 rounded-[24px] shadow-sm transition-transform hover:scale-110">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2"><path strokeLinecap="round" strokeLinejoin="round" d="M1.5 8.5h13v9H1.5V8.5zM14.5 11.5h3l3 3v3h-6v-6z" /><circle cx="5.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></svg>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold text-black tracking-widest uppercase">Free Delivery</span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">On all orders above ₹{threshold}</span>
            </div>
          </div>
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 text-[#00bda5] bg-slate-50 p-5 rounded-[24px] shadow-sm transition-transform hover:scale-110">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2"><circle cx="12" cy="9" r="6" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 14.5l-2.5 6L12 18l5.5 2.5L15 14.5" /></svg>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold text-black tracking-widest uppercase">Trusted Worldwide</span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Trusted by professionals</span>
            </div>
          </div>
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 text-[#00bda5] bg-slate-50 p-5 rounded-[24px] shadow-sm transition-transform hover:scale-110">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold text-black tracking-widest uppercase">ISO Compliance</span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">ISO 9001:2015 Certified</span>
            </div>
          </div>
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 text-[#00bda5] bg-slate-50 p-5 rounded-[24px] shadow-sm transition-transform hover:scale-110">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 22C6.5 22 3 17.5 3 12c0-4.5 3-8.5 9-10 0 5 2 8 6 9-1 .5-2 .8-3 .8a6 6 0 006-6c1 2 1.5 4 1.5 6.2C22.5 17.5 17.5 22 12 22z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 22V14" />
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-base font-bold text-black tracking-widest uppercase">Eco-Certified</span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Safe for you & the planet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
