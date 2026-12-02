import { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { TEMP_SEO_DRAFTS } from "@lib/constants/temp-seo-drafts"
import { getSeoForProduct } from "@lib/util/seo"
import { getImagesForVariant, loadProductPageData } from "@lib/util/product-page"
import ProductTemplate from "@modules/products/templates"
import RelatedProducts from "@modules/products/components/related-products"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"

export const dynamic = "force-dynamic"
export const dynamicParams = true

type Props = {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ v_id?: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { handle } = await props.params
  const draft = TEMP_SEO_DRAFTS[handle]

  if (!draft) {
    notFound()
  }

  const { product } = await loadProductPageData(handle)
  const customSeo = getSeoForProduct(handle)
  const title = `[TEMP PREVIEW] ${customSeo?.title || `${product.title} | ProCare`}`
  const description = customSeo?.description || draft.description

  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function TempProductPreviewPage(props: Props) {
  const { handle } = await props.params
  const searchParams = await props.searchParams
  const selectedVariantId = searchParams.v_id

  const draft = TEMP_SEO_DRAFTS[handle]
  if (!draft) {
    notFound()
  }

  const { region, product } = await loadProductPageData(handle)

  // Overlay the proposed subtitle and description without mutating production DB state
  const previewProduct = {
    ...product,
    subtitle: draft.subtitle !== undefined ? draft.subtitle : product.subtitle,
    description: draft.description,
  }

  const images = getImagesForVariant(previewProduct, selectedVariantId)
  const liveHref = `/products/${handle}${selectedVariantId ? `?v_id=${encodeURIComponent(selectedVariantId)}` : ""}`

  return (
    <>
      <div
        role="region"
        aria-label="SEO draft preview notice"
        className="w-full bg-amber-50 border-b border-amber-200 text-amber-950 text-xs sm:text-sm"
      >
        <div className="max-w-[1488px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded font-semibold bg-amber-200/80 text-amber-950 text-[11px] uppercase tracking-wide">
              Draft Preview (/temp)
            </span>
            <span className="text-amber-900">{draft.reviewSummary}</span>
          </div>
          <Link
            href={liveHref}
            className="font-semibold underline underline-offset-2 text-amber-950 hover:text-black shrink-0"
          >
            Compare with Live Page &rarr;
          </Link>
        </div>
      </div>
      <ProductTemplate
        product={previewProduct}
        region={region}
        countryCode="in"
        images={images}
        relatedProducts={
          <Suspense fallback={<SkeletonRelatedProducts />}>
            <RelatedProducts product={previewProduct} countryCode="in" isStaging={true} />
          </Suspense>
        }
      />
    </>
  )
}
