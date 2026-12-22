import { Metadata } from "next"
import { Suspense } from "react"
import { listProducts } from "@lib/data/products"
import { getSeoForProduct } from "@lib/util/seo"
import { getImagesForVariant, loadProductPageData } from "@lib/util/product-page"
import ProductTemplate from "@modules/products/templates"
import RelatedProducts from "@modules/products/components/related-products"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import MetaViewContentTracker from "@modules/products/components/meta-view-content-tracker"

export const dynamic = "force-dynamic"
export const dynamicParams = true

type Props = {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ v_id?: string }>
}

export async function generateStaticParams() {
  try {
    const { response } = await listProducts({
      queryParams: { limit: 100, fields: "handle" },
    })

    return response.products
      .map((product) => ({
        handle: product.handle,
      }))
      .filter((param) => param.handle)
  } catch (error) {
    console.error(
      `Failed to generate static paths for product pages: ${error instanceof Error ? error.message : "Unknown error"}.`
    )
    return []
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const { handle } = params
  const { product } = await loadProductPageData(handle)

  const customSeo = getSeoForProduct(handle)
  const title = customSeo?.title || `${product.title} | ProCare`
  const description = customSeo?.description || product.description || `${product.title}`
  const keywords = customSeo?.keywords
    ? customSeo.keywords.split(",").map((k) => k.trim())
    : undefined

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `/products/${handle}`,
    },
    openGraph: {
      title,
      description,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const searchParams = await props.searchParams
  const selectedVariantId = searchParams.v_id

  const { region, product: pricedProduct } = await loadProductPageData(params.handle)
  const images = getImagesForVariant(pricedProduct, selectedVariantId)

  return (
    <>
      <MetaViewContentTracker
        title={pricedProduct.title}
        id={pricedProduct.id}
        value={pricedProduct.variants?.[0]?.calculated_price?.calculated_amount || 0}
      />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode="in"
        images={images}
        relatedProducts={
          <Suspense fallback={<SkeletonRelatedProducts />}>
            <RelatedProducts product={pricedProduct} countryCode="in" isStaging={true} />
          </Suspense>
        }
      />
    </>
  )
}
