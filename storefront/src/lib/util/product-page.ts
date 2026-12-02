import { notFound } from "next/navigation"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { HttpTypes } from "@medusajs/types"

/**
 * Resolves the India region and product record by handle, triggering 404 if absent.
 */
export async function loadProductPageData(handle: string): Promise<{
  region: HttpTypes.StoreRegion
  product: HttpTypes.StoreProduct
}> {
  const region = await getRegion("in")

  if (!region) {
    notFound()
  }

  const product = await listProducts({
    regionId: region.id,
    queryParams: { handle },
  }).then(({ response }) => response.products[0])

  if (!product) {
    notFound()
  }

  return { region, product }
}

/**
 * Filters product images to those assigned to the selected variant when available.
 */
export function getImagesForVariant(
  product: HttpTypes.StoreProduct,
  selectedVariantId?: string
): HttpTypes.StoreProductImage[] {
  const productImages = product.images?.length
    ? product.images
    : product.thumbnail
      ? ([
          { id: "thumbnail", url: product.thumbnail },
        ] as HttpTypes.StoreProductImage[])
      : []

  if (!selectedVariantId || !product.variants) {
    return productImages
  }

  const variant = product.variants.find((v) => v.id === selectedVariantId)
  if (!variant || !variant.images?.length) {
    return productImages
  }

  const imageIdsMap = new Map(variant.images.map((i) => [i.id, true]))
  return productImages.filter((i) => imageIdsMap.has(i.id))
}
