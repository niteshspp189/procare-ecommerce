"use client"

import React, { Suspense, useState, useMemo, useRef } from "react"
import { HttpTypes } from "@medusajs/types"
import ImageGallery from "@modules/products/components/image-gallery"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { useCartDrawer } from "@lib/context/cart-drawer-context"
import { addToCart } from "@lib/data/cart"
import ProductPrice from "@modules/products/components/product-price"
import { getProductPrice } from "@lib/util/get-product-price"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { isEqual } from "lodash"
import { useSearchParams, useRouter } from "next/navigation"
import Button from "@modules/common/components/button"
import { isGenuineOption } from "@lib/util/product"
import { trackMetaEvent } from "@lib/util/meta-pixel"
import { fetchShippingThresholdClient } from "@lib/util/shipping-threshold"
import MetaViewContentTracker from "@modules/products/components/meta-view-content-tracker"
import { clx } from "@medusajs/ui"
import StarRating from "@modules/common/components/star-rating"

const AVAILABLE_BADGES: { label: string; imgFile: string; id?: string }[] = [
    // PRO Line
    { label: "PRO CLEAN", imgFile: "pro-clean.png", id: "pro-clean" },
    { label: "PRO FRESH", imgFile: "pro-fresh.png", id: "pro-fresh" },
    { label: "PRO CARE", imgFile: "pro-care.png", id: "pro-care" },
    { label: "PRO SHINE", imgFile: "pro-shine.png", id: "pro-shine" },
    { label: "PRO Active", imgFile: "pro-active.png", id: "pro-active" },
    { label: "PRO Accessories", imgFile: "pro-accessories.png", id: "pro-accessories" },
    { label: "PRO Color", imgFile: "pro-color-green.png", id: "pro-color-green" },
    { label: "PRO Color Green", imgFile: "pro-color-green.png", id: "pro-color-green" },

    // Benefits
    { label: "Ease", imgFile: "ease.png", id: "ease" },
    { label: "Essentials", imgFile: "essentials.png", id: "essentials" },
    { label: "Comfort", imgFile: "comfort.png", id: "comfort" },
    { label: "Cushioning", imgFile: "cushioning.png", id: "cushioning" },
    { label: "Stability", imgFile: "stability.png", id: "stability" },
    { label: "Skin Friendly", imgFile: "skin-friendly.png", id: "skin-friendly" },
    { label: "Eco Friendly", imgFile: "eco-friendly.png", id: "eco-friendly" },
    { label: "Lightweight", imgFile: "light-weight.png", id: "light-weight" },
    { label: "Light Weight", imgFile: "light-weight.png", id: "light-weight" },
    { label: "Made in Europe", imgFile: "made-in-europe.png", id: "made-in-europe" },
    { label: "Made In Europe", imgFile: "made-in-europe.png", id: "made-in-europe" },
    { label: "European Expertise", imgFile: "europian-experts.png", id: "europian-experts" },
    { label: "Europian Experts", imgFile: "europian-experts.png", id: "europian-experts" },
    { label: "Fragrance", imgFile: "fragnance.png", id: "fragnance" },
    { label: "Fragnance", imgFile: "fragnance.png", id: "fragnance" },
    { label: "Shine", imgFile: "shine.png", id: "shine" },
    { label: "Create Natural Shine", imgFile: "create-natural-shine.png", id: "create-natural-shine" },
    { label: "Cleaning", imgFile: "cleaning.png", id: "cleaning" },
    { label: "Effective Clean", imgFile: "effective-cleaning-agent.png", id: "effective-clean" },
    { label: "Effective Cleaning Agent", imgFile: "effective-cleaning-agent.png", id: "effective-cleaning-agent" },
    { label: "Color Refreshing", imgFile: "color-refreshing.png", id: "color-refreshing" },
    { label: "Long Lasting Freshness", imgFile: "long-lasting-freshness.png", id: "long-lasting-freshness" },
    { label: "Helps Fight Fungi & Bacteria", imgFile: "helps-fight-fungi-and-bacteria.png", id: "helps-fight-fungi-and-bacteria" },
    { label: "Helps Fight Fungi And Bacteria", imgFile: "helps-fight-fungi-and-bacteria.png", id: "helps-fight-fungi-and-bacteria" },
    { label: "Absorb Moisture", imgFile: "absorb-mositure.png", id: "absorb-mositure" },
    { label: "Absorb Mositure", imgFile: "absorb-mositure.png", id: "absorb-mositure" },
    { label: "Odour Control", imgFile: "odour-control.png", id: "odour-control" },
    { label: "Hand Washable", imgFile: "hand-washable.png", id: "hand-washable" },
    { label: "Help Remove Trapped Dust", imgFile: "help-remove-trapped-dust.png", id: "help-remove-trapped-dust" },
    { label: "Help Slide Feet Into Shoes", imgFile: "help-to-slidethe-feet-into-shoes.png", id: "help-to-slidethe-feet-into-shoes" },
    { label: "Help To Slidethe Feet Into Shoes", imgFile: "help-to-slidethe-feet-into-shoes.png", id: "help-to-slidethe-feet-into-shoes" },

    // Features / Materials
    { label: "Complete Kit", imgFile: "complete-kit.png", id: "complete-kit" },
    { label: "With Cleaning Brush", imgFile: "with-cleaning-brush.png", id: "with-cleaning-brush" },
    { label: "Brush & Pumice Combo", imgFile: "brush-and-pumice-combo.png", id: "brush-and-pumice-combo" },
    { label: "Brush And Pumice Combo", imgFile: "brush-and-pumice-combo.png", id: "brush-and-pumice-combo" },
    { label: "Gel Comfort", imgFile: "gel-comfort.png", id: "gel-comfort" },
    { label: "High Density Sponge", imgFile: "high-density-sponge.png", id: "high-density-sponge" },
    { label: "High Quality Wood", imgFile: "high-quality-wood.png", id: "high-quality-wood" },
    { label: "High Quality Wood 1", imgFile: "high-quality-wood-1.png", id: "high-quality-wood-1" },
    { label: "High Quality Bristles", imgFile: "high-quality-bristles.png", id: "high-quality-bristles" },
    { label: "Genuine Horse Hair Bristles", imgFile: "genuine-hair-horse-brush.png", id: "genuine-hair-horse-brush" },
    { label: "Genuine Hair Horse Brush", imgFile: "genuine-hair-horse-brush.png", id: "genuine-hair-horse-brush" },
    { label: "High Grade Steel", imgFile: "high-grade-steel.png", id: "high-grade-steel" },
    { label: "Leather Grip Handle", imgFile: "leather-grip-handle.png", id: "leather-grip-handle" },
    { label: "Anti Slip Handle", imgFile: "anti-slip-handle.png", id: "anti-slip-handle" },
    { label: "Replaceable Rollers", imgFile: "replacable-rollers.png", id: "replacable-rollers" },
    { label: "Replacable Rollers", imgFile: "replacable-rollers.png", id: "replacable-rollers" },
    { label: "For Coarse & Fine Filing", imgFile: "for-coarse-and-fine-filing.png", id: "for-coarse-and-fine-filing" },
    { label: "For Coarse And Fine Filing", imgFile: "for-coarse-and-fine-filing.png", id: "for-coarse-and-fine-filing" },
    { label: "Remove Callus & Dead Skin", imgFile: "remove-callus-and-dead-skin.png", id: "remove-callus-and-dead-skin" },
    { label: "Remove Callus And Dead Skin", imgFile: "remove-callus-and-dead-skin.png", id: "remove-callus-and-dead-skin" },
    { label: "Maintains Original Shape", imgFile: "maintains-the-originals-shape.png", id: "maintains-the-originals-shape" },
    { label: "Maintains The Originals Shape", imgFile: "maintains-the-originals-shape.png", id: "maintains-the-originals-shape" },
    { label: "Contain High Quality", imgFile: "contain-high-quality.png", id: "contain-high-quality" },
    { label: "Protect", imgFile: "protect.png", id: "protect" },
    { label: "Water Protection", imgFile: "water-protection.png", id: "water-protection" },
    { label: "Water Protect", imgFile: "water-protect.png", id: "water-protect" },
    { label: "Multi-Purpose Design", imgFile: "multi-purpose-design.png", id: "multi-purpose-design" },
    { label: "Multi Purpose Design", imgFile: "multi-purpose-design.png", id: "multi-purpose-design" },
    { label: "Chromium Plated Finish", imgFile: "chromium-plated-finish.png", id: "chromium-plated-finish" },
    { label: "Pack of 2 Rollers", imgFile: "pack-of-2-roller.png", id: "pack-of-2-roller" },
    { label: "Pack Of 2 Roller", imgFile: "pack-of-2-roller.png", id: "pack-of-2-roller" },
    { label: "Multi Step Nail Buffer", imgFile: "multi-step-nail-buffer.png", id: "multi-step-nail-buffer" },
    { label: "Premium Stainless Steel", imgFile: "premium-stainless-steel.png", id: "premium-stainless-steel" },
    { label: "Natural Lotus Wood", imgFile: "natural-lotus-wood.png", id: "natural-lotus-wood" },
    { label: "Prevents Creasing", imgFile: "prevents-creasing.png", id: "prevents-creasing" },
    { label: "Natural Cedar Wood", imgFile: "natural-cedar-wood.png", id: "natural-cedar-wood" },
    { label: "Beech Wood Handle", imgFile: "beech-wood-handle.png", id: "beech-wood-handle" },

    // Logistics
    { label: "Free Shipping", imgFile: "free-shipping.png", id: "free-shipping" },
    { label: "15 Day Return", imgFile: "15-day-return.png", id: "15-day-return" },
    { label: "Travel Friendly", imgFile: "travel-freindly.png", id: "travel-freindly" },
    { label: "Travel Freindly", imgFile: "travel-freindly.png", id: "travel-freindly" },
]

const AVAILABLE_ICON_FILES = new Set<string>([
    ...AVAILABLE_BADGES.map((b) => b.imgFile),
    "effective-clean.png",
    "european-expertise.png",
])

const HOW_TO_USE_ASSETS: Record<string, { maxStep: number; hasRecommended: boolean }> = {
    "active-cricket": { maxStep: 3, hasRecommended: false },
    "active-cycling": { maxStep: 3, hasRecommended: false },
    "active-running": { maxStep: 3, hasRecommended: false },
    "application-brush": { maxStep: 4, hasRecommended: false },
    "black-shoe-cream": { maxStep: 3, hasRecommended: false },
    "brown-self-shine": { maxStep: 5, hasRecommended: false },
    "brush-and-pumice-combo": { maxStep: 8, hasRecommended: true },
    "comfort-air-walk-gel": { maxStep: 4, hasRecommended: false },
    "comfort-gel-foot-bed": { maxStep: 4, hasRecommended: false },
    "double-sided-foot-file-purple": { maxStep: 8, hasRecommended: true },
    "dual-action-foot-file-turqouise": { maxStep: 7, hasRecommended: true },
    "ease-aloe-vera": { maxStep: 7, hasRecommended: true },
    "ease-pacific-blue": { maxStep: 3, hasRecommended: false },
    "ease-soft": { maxStep: 4, hasRecommended: false },
    "easy-care-combo-pack-neutral": { maxStep: 8, hasRecommended: true },
    "foam-cleaner": { maxStep: 6, hasRecommended: false },
    "gel-comfort-heel-lovers": { maxStep: 7, hasRecommended: true },
    "gel-comfort-heel-pad": { maxStep: 5, hasRecommended: true },
    "gloss-brush": { maxStep: 4, hasRecommended: false },
    "heel-liner": { maxStep: 5, hasRecommended: false },
    "horse-hair-brush": { maxStep: 4, hasRecommended: false },
    "hydroshield": { maxStep: 5, hasRecommended: false },
    "instant-shine": { maxStep: 4, hasRecommended: false },
    "leather-moisturizer": { maxStep: 3, hasRecommended: false },
    "loving-my-bag-kit": { maxStep: 8, hasRecommended: true },
    "magic-pedi": { maxStep: 10, hasRecommended: true },
    "memory-foam": { maxStep: 3, hasRecommended: false },
    "nail-buffer": { maxStep: 7, hasRecommended: true },
    "nail-clipper": { maxStep: 7, hasRecommended: true },
    "nail-file": { maxStep: 7, hasRecommended: false },
    "navy-white": { maxStep: 8, hasRecommended: true },
    "pedi-roller-pack": { maxStep: 5, hasRecommended: true },
    "perfect-clean-gel": { maxStep: 3, hasRecommended: false },
    "power-cleaning-shampoo": { maxStep: 5, hasRecommended: false },
    "premium-shoe-care-kit": { maxStep: 6, hasRecommended: true },
    "premium-sneaker-care-kit": { maxStep: 8, hasRecommended: true },
    "shoe-cream-with-applicator": { maxStep: 5, hasRecommended: false },
    "shoe-deo": { maxStep: 4, hasRecommended: false },
    "shoe-horn-metal-52-cm": { maxStep: 5, hasRecommended: false },
    "smooth-feet-pumice": { maxStep: 7, hasRecommended: true },
    "sneaker-cleaning-kit": { maxStep: 5, hasRecommended: false },
    "sneaker-wipes": { maxStep: 5, hasRecommended: false },
    "sneaker-wipes-pack-of-30-kit": { maxStep: 8, hasRecommended: true },
    "sports-and-sneaker-cleaning": { maxStep: 6, hasRecommended: false },
    "suede-brush": { maxStep: 4, hasRecommended: false },
    "suede-n-nubuck-2in1": { maxStep: 7, hasRecommended: true },
    "suede-n-nubuck-kit": { maxStep: 8, hasRecommended: true },
    "suede-n-nubuck-renovator": { maxStep: 5, hasRecommended: false },
}

function normalizeBadgeString(str: string): string {
    return (str || "")
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/replacable/g, "replaceable")
        .replace(/rollers/g, "roller")
        .replace(/freindly/g, "friendly")
        .replace(/mositure/g, "moisture")
        .replace(/fragnance/g, "fragrance")
        .replace(/europian/g, "european")
        .replace(/experts/g, "expertise")
        .replace(/[-_]/g, " ")
        .replace(/[^a-z0-9 ]/g, "")
        .trim()
        .replace(/\s+/g, " ")
}

const s = {
  container: { width: '100%', backgroundColor: '#f9f9fb', color: '#000', paddingBottom: '80px' },
  inner: { maxWidth: '1488px', margin: '0 auto', padding: '0 24px' },
  breadcrumb: { padding: '20px 0', fontSize: '12px', color: '#888' },
  howSection: { backgroundColor: '#fff', color: '#000', padding: '80px 0' },
  btnBuy: { flex: 1, padding: '14px', backgroundColor: '#000', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', textAlign: 'center' as const },
  btnCart: { flex: 1, padding: '14px', backgroundColor: '#f3f4f6', color: '#000', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', textAlign: 'center' as const },
}

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
  images?: HttpTypes.StoreProductImage[]
  relatedProducts?: React.ReactNode
}

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt: any) => {
    acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}

const StagingProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
  images: propImages,
  relatedProducts,
}) => {
  const imgBase = '/images/product-detail-images/'
  const router = useRouter()
  const { openDrawer } = useCartDrawer()
  const [isAdding, setIsAdding] = useState(false)
  const [isBuying, setIsBuying] = useState(false)
  const [quantity, setQuantity] = useState(1)

  const searchParams = useSearchParams()
  const vId = searchParams?.get("v_id")

  const sortedVariants = useMemo(() => {
    if (!product?.variants || product.variants.length <= 1) {
      return product?.variants || []
    }
    return [...product.variants].sort((a, b) => {
      for (const option of product.options || []) {
        const valA = a.options?.find(o => o.option_id === option.id)?.value
        const valB = b.options?.find(o => o.option_id === option.id)?.value
        
        const indexA = option.values?.findIndex(v => v.value === valA) ?? -1
        const indexB = option.values?.findIndex(v => v.value === valB) ?? -1
        
        if (indexA !== indexB) {
          return indexA - indexB
        }
      }
      return 0
    })
  }, [product?.variants, product?.options])

  const initialOptions = useMemo(() => {
    if (vId && product?.variants) {
      const targetVariant = product.variants.find((v) => v.id === vId)
      if (targetVariant) {
        return optionsAsKeymap(targetVariant.options) ?? {}
      }
    }
    if (sortedVariants.length > 0) {
      return optionsAsKeymap(sortedVariants[0].options) ?? {}
    }
    return {}
  }, [sortedVariants, vId, product?.variants])

  const [options, setOptions] = useState<Record<string, string | undefined>>(initialOptions)
  const [threshold, setThreshold] = useState(499)

  React.useEffect(() => {
    fetchShippingThresholdClient().then((value) => {
      if (value !== null) setThreshold(value)
    })
  }, [])

  React.useEffect(() => {
    if (vId && product?.variants && Object.keys(options).length === 0) {
      const targetVariant = product.variants.find((v) => v.id === vId)
      if (targetVariant) {
        const variantOptions = optionsAsKeymap(targetVariant.options)
        setOptions(variantOptions ?? {})
        return
      }
    }
    if (product?.variants?.length === 1 && Object.keys(options).length === 0) {
      const variantOptions = optionsAsKeymap(product.variants[0].options)
      setOptions(variantOptions ?? {})
    } else if (sortedVariants.length > 1 && Object.keys(options).length === 0) {
      const variantOptions = optionsAsKeymap(sortedVariants[0].options)
      setOptions(variantOptions ?? {})
    }
  }, [product?.variants, sortedVariants, vId])

  const selectedVariant = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) {
      return
    }

    const matchedByOptions = product.variants.find((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return isEqual(variantOptions, options)
    })

    if (matchedByOptions) {
      return matchedByOptions
    }

    if (vId) {
      const target = product.variants.find((v) => v.id === vId)
      if (target) return target
    }

    return sortedVariants[0]
  }, [product?.variants, sortedVariants, options, vId])

  const inStock = useMemo(() => {
    if (!selectedVariant) return false
    if (!selectedVariant.manage_inventory) return true
    if (selectedVariant.allow_backorder) return true
    return ((selectedVariant as any).inventory_quantity || 0) > 0
  }, [selectedVariant])

const formatSpecValue = (value: any): string => {
  if (value === null || value === undefined) return ""
  if (Array.isArray(value)) {
    return value.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(", ").replace(/\*\*/g, '')
  }
  if (typeof value === 'object') {
    return JSON.stringify(value).replace(/\*\*/g, '')
  }
  return String(value).replace(/\*\*/g, '')
}

  const images = useMemo(() => {
    let productImages: HttpTypes.StoreProductImage[] = []
    
    if (product?.thumbnail) {
      productImages.push({ id: "thumbnail", url: product.thumbnail } as any)
    }
    
    if (product?.images?.length) {
      productImages = [...productImages, ...product.images]
    }

    if (productImages.length === 0) {
      productImages.push({ id: 'placeholder', url: '/images/polish.jpeg' } as any)
    }

    if (!selectedVariant) {
      return productImages
    }

    let metaImgs: HttpTypes.StoreProductImage[] = []
    const meta = selectedVariant.metadata as Record<string, string>
    const vObj = selectedVariant as any

    if (meta) {
      if (meta.thumbnail && meta.thumbnail !== meta.image_1) {
        metaImgs.push({ id: 'vthumb', url: meta.thumbnail } as any)
      }
      if (meta.image_1) metaImgs.push({ id: 'v1', url: meta.image_1 } as any)
      if (meta.image_2) metaImgs.push({ id: 'v2', url: meta.image_2 } as any)
      if (meta.image_3) metaImgs.push({ id: 'v3', url: meta.image_3 } as any)
      if (meta.image_4) metaImgs.push({ id: 'v4', url: meta.image_4 } as any)
      if (meta.image_5) metaImgs.push({ id: 'v5', url: meta.image_5 } as any)
      if (meta.image_6) metaImgs.push({ id: 'v6', url: meta.image_6 } as any)
    }

    let variantImages: HttpTypes.StoreProductImage[] = []
    if (vObj?.images && Array.isArray(vObj.images) && vObj.images.length > 0) {
      const explicitThumb = meta?.thumbnail || vObj?.thumbnail
      if (explicitThumb) {
        variantImages = [{ id: 'explicit_thumb', url: explicitThumb } as any, ...vObj.images]
      } else {
        variantImages = vObj.images
      }
    }

    let rawList: HttpTypes.StoreProductImage[] = []

    if (metaImgs.length > 1) {
      rawList = metaImgs
    } else if (variantImages.length > 0) {
      rawList = variantImages
    } else if (metaImgs.length === 1) {
      rawList = metaImgs
    } else if (vObj?.thumbnail) {
      rawList = [{ id: 'vadmin_thumb', url: vObj.thumbnail } as any, ...productImages]
    } else {
      rawList = productImages
    }

    // Deduplicate images by normalized filename/path so repeat images NEVER occur
    const seenFiles = new Set<string>()
    const uniqueList: HttpTypes.StoreProductImage[] = []

    for (const img of rawList) {
      if (!img || !img.url) continue
      const cleanUrl = img.url.split('?')[0].replace(/\/+$/, '')
      const fileName = cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1).toLowerCase()
      if (!seenFiles.has(fileName)) {
        seenFiles.add(fileName)
        uniqueList.push(img)
      }
    }

    return uniqueList.length > 0 ? uniqueList : rawList
  }, [product, selectedVariant])

  const isSingleDefaultVariant = useMemo(() => {
    if (!product?.variants || product.variants.length !== 1) return false
    const opts = product.variants[0].options || []
    if (opts.length === 0) return true
    return (opts as any[]).every((opt: any) => {
      const val = (opt.value || '').toLowerCase()
      return val === 'default' || val === 'default variant' || val === 'standard' || val === ''
    })
  }, [product?.variants])

  const setOptionValue = (optionId: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  React.useEffect(() => {
    if (!selectedVariant?.id) return
    if (typeof window !== "undefined") {
      const currentParams = new URLSearchParams(window.location.search)
      if (currentParams.get("v_id") !== selectedVariant.id) {
        currentParams.set("v_id", selectedVariant.id)
        const newUrl = `${window.location.pathname}?${currentParams.toString()}`
        window.history.replaceState(null, "", newUrl)
      }
    }
  }, [selectedVariant?.id])

  React.useEffect(() => {
    router.prefetch("/checkout?step=address")
    router.prefetch("/checkout")
  }, [router])

  const { cheapestPrice, variantPrice } = getProductPrice({
    product,
    variantId: selectedVariant?.id,
  })
  const selectedPrice = selectedVariant ? variantPrice : cheapestPrice
  const hasDiscount = Boolean(
    selectedPrice &&
      selectedPrice.original_price_number &&
      selectedPrice.calculated_price_number &&
      selectedPrice.original_price_number > selectedPrice.calculated_price_number
  )
  const discountPercentage = hasDiscount
    ? Math.round(
        ((selectedPrice!.original_price_number! -
          selectedPrice!.calculated_price_number!) /
          selectedPrice!.original_price_number!) *
          100
      )
    : 0

  // Dynamic details
  const title = product?.title || "Professional Shoe Care Kit"
  const breadcrumbName = product?.title || "PRO Sport Performance Insole"
  const productMeta = (product?.metadata ?? {}) as Record<string, any>
  const descriptionH1 = String(productMeta.description_h1 || "").trim()
  const subtitle = product?.subtitle || product?.description?.slice(0, 100) || "A stain & water repellent that performs and is earth friendly"
  const sizeDisplay = useMemo(() => {
    const meta = (product?.metadata || {}) as Record<string, any>
    const specs = (meta.product_specifications || {}) as Record<string, any>
    if (meta.size && typeof meta.size === "string" && meta.size.trim() !== "") {
      return meta.size.trim()
    }
    const specSize = specs["Net Volume"] || specs["Volume"] || specs["Size"] || specs["Net Weight"] || specs["Weight"] || specs["Pack Size"] || specs["Quantity"]
    if (specSize && typeof specSize === "string" && specSize.trim() !== "") {
      return specSize.trim()
    }
    for (const [key, val] of Object.entries(specs)) {
      if (val && typeof val === "string" && (key.toLowerCase().includes("volume") || key.toLowerCase().includes("size") || key.toLowerCase().includes("weight") || key.toLowerCase().includes("quantity"))) {
        return val.trim()
      }
    }
    const varTitle = product?.variants?.[0]?.title
    if (varTitle && !varTitle.toLowerCase().includes("default") && varTitle.trim() !== "") {
      return varTitle.trim()
    }
    const optVal = product?.variants?.[0]?.options?.[0]?.value
    if (optVal && !optVal.toLowerCase().includes("default") && optVal.trim() !== "") {
      return optVal.trim()
    }
    return ""
  }, [product])

  const hasGenuineSize = useMemo(() => {
    if (!sizeDisplay || typeof sizeDisplay !== "string") return false
    const cleaned = sizeDisplay.trim().toLowerCase()
    if (!cleaned) return false
    const nonGenuineKeywords = [
      "one size", "default", "default variant", "standard", "regular", "universal",
      "kit", "carekit", "care kit", "pediroller", "fileturqouise", "heelliner",
      "clipperturqouise", "bufferturqouise", "pumice-turqouise", "combo-turqouise",
      "pack-black", "pack-neutral", "single", "n/a", "none"
    ]
    if (nonGenuineKeywords.includes(cleaned)) return false
    if (product?.title && cleaned === product.title.trim().toLowerCase()) return false
    if (product?.subtitle && cleaned === product.subtitle.trim().toLowerCase()) return false
    return true
  }, [sizeDisplay, product?.title, product?.subtitle])

  const handleAddToCart = async () => {
    if (!inStock) return
    setIsAdding(true)
    const variantId = selectedVariant?.id || product?.variants?.[0]?.id
    if (variantId) {
      try {
        await addToCart({ variantId, quantity, countryCode })
        trackMetaEvent("AddToCart", {
          content_name: title,
          content_ids: [variantId],
          value: (selectedPrice?.calculated_price_number || 0) * quantity,
          currency: "INR",
        })
        openDrawer()
      } catch (err) {
        console.error(err)
      }
    }
    setIsAdding(false)
  }

  const handleBuyNow = async () => {
    if (!inStock || isBuying) return
    setIsBuying(true)
    const variantId = selectedVariant?.id || product?.variants?.[0]?.id
    if (variantId) {
      try {
        trackMetaEvent("AddToCart", {
          content_name: title,
          content_ids: [variantId],
          value: (selectedPrice?.calculated_price_number || 0) * quantity,
          currency: "INR",
        })
        await addToCart({ variantId, quantity, countryCode })
        router.push(`/checkout?step=address`)
      } catch (err) {
        console.error(err)
        setIsBuying(false)
      }
    } else {
      setIsBuying(false)
    }
  }

  const [activeAccordion, setActiveAccordion] = useState<string | null>("description")
  const [faqOpen, setFaqOpen] = useState<number | null>(null)
  const howScrollRef = useRef<HTMLDivElement>(null)
  const [activeHowStep, setActiveHowStep] = useState(0)

  const toggleAccordion = (name: string) => {
    setActiveAccordion(activeAccordion === name ? null : name)
  }

  const metadata = (product?.metadata || {}) as Record<string, any>

  const mrpSeed = useMemo(() => {
    return product?.id?.split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0) ?? 7
  }, [product?.id])

  const parseLines = (content: any): string[] => {
    if (!content) return []
    const str = typeof content === 'string' ? content
      : Array.isArray(content) ? (content as any[]).map((c: any) => typeof c === 'string' ? c : c?.description || c?.title || '').join('\n')
      : JSON.stringify(content)
    return str.replace(/\*\*/g, '').split('\n')
      .map((l: string) => l.replace(/^[-•*]\s*/, '').replace(/^\d+\.\s*/, '').trim().replace(/ {2,}/g, ' '))
      .filter((l: string) => l.length > 0)
  }

  const howToUseSteps = useMemo((): { stepNum: number; title: string; description: string }[] => {
    if (!metadata.how_to_use) return []
    
    let rawLines: string[] = []
    if (typeof metadata.how_to_use === 'string') {
      const lines = metadata.how_to_use.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0)
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const stepMatch = line.match(/^step\s*\d+\s*:\s*(.*)/i)
        if (stepMatch) {
          const content = stepMatch[1].trim()
          // Check if next line is description (doesn't start with Step)
          if (i + 1 < lines.length && !/^step\s*\d+/i.test(lines[i + 1])) {
            const nextLine = lines[i + 1].trim().replace(/^\s*\d+\s*[\s:.–-]\s*/, "").trim()
            rawLines.push(`${content}: ${nextLine}`)
            i++ // skip consumed next line
          } else {
            rawLines.push(content)
          }
        } else {
          rawLines.push(line.replace(/^\s*\d+\s*[\s:.–-]\s*/, "").trim())
        }
      }
    } else if (Array.isArray(metadata.how_to_use)) {
      rawLines = (metadata.how_to_use as any[]).map(step => {
        if (!step) return ""
        const t = String(step.title || "").trim()
        const d = String(step.description || "").trim()
        return t && d ? `${t}: ${d}` : t || d
      }).filter(Boolean)
    }

    if (product.handle?.includes("shoe-cream-with-applicator")) {
      rawLines = rawLines.filter(line => !/shake\s+the\s+bottle/i.test(line))
    }

    return rawLines.map((lineText, i) => {
      let cleanText = lineText.replace(/\*\*/g, '').trim()
      cleanText = cleanText.replace(/^step\s*\d+\s*[\s:.–-]*\s*/i, '').trim()

      const colonIdx = cleanText.indexOf(':')
      if (colonIdx > 0 && colonIdx < 40) {
        return {
          stepNum: i + 1,
          title: cleanText.substring(0, colonIdx).trim(),
          description: cleanText.substring(colonIdx + 1).trim()
        }
      }

      return {
        stepNum: i + 1,
        title: "",
        description: cleanText
      }
    })
  }, [metadata.how_to_use, product.handle])

  const mergedSpecifications = useMemo(() => {
    const rawSpecs: Record<string, any> = (metadata.product_specifications && typeof metadata.product_specifications === 'object')
      ? { ...metadata.product_specifications }
      : {}
    
    // Check if Suitable For is in metadata at top level
    const topSuitableFor = metadata.suitable_for || metadata["Suitable For"] || metadata["suitable_for"]
    if (topSuitableFor && typeof topSuitableFor === 'string') {
      let foundKey = "Suitable For"
      for (const k of Object.keys(rawSpecs)) {
        if (k.toLowerCase().includes("suitable")) {
          foundKey = k
          break
        }
      }
      const existingVal = rawSpecs[foundKey]
      if (!existingVal || typeof existingVal !== 'string' || topSuitableFor.length >= existingVal.length) {
        rawSpecs[foundKey] = topSuitableFor
      }
    }

    const cleanedSpecs: Record<string, string> = {}
    for (const [key, val] of Object.entries(rawSpecs)) {
      const cleanKey = String(key || '').replace(/^[\s•\-\*]+/, '').trim()
      const cleanVal = String(val || '').replace(/^[\s•\-\*]+/, '').trim()
      if (cleanKey && cleanVal) {
        cleanedSpecs[cleanKey] = cleanVal
      }
    }

    return Object.keys(cleanedSpecs).length > 0 ? cleanedSpecs : null
  }, [metadata])

  const categoryType = useMemo(() => {
    const cats = product?.categories || []
    for (const cat of cats) {
      const h = (cat.handle || "").toLowerCase()
      const n = (cat.name || "").toLowerCase()
      if (h.includes("insole") || n.includes("insole")) return "insoles"
      if (h.includes("foot") || n.includes("foot")) return "foot-care"
      if (h.includes("accessori") || n.includes("accessori")) return "accessories"
      if (h.includes("shoe") || n.includes("shoe care") || n.includes("cleaner")) return "shoe-care"
    }

    const titleLower = (product?.title || "").toLowerCase()
    const handleLower = (product?.handle || "").toLowerCase()

    if (titleLower.includes("insole") || handleLower.includes("insole") || handleLower.includes("heel")) return "insoles"
    if (titleLower.includes("pedi") || titleLower.includes("foot") || titleLower.includes("nail") || titleLower.includes("pumice") || handleLower.includes("foot") || handleLower.includes("nail") || handleLower.includes("pumice")) return "foot-care"
    if (titleLower.includes("brush") || titleLower.includes("tree") || titleLower.includes("horn") || handleLower.includes("brush") || handleLower.includes("tree") || handleLower.includes("horn")) return "accessories"

    return "shoe-care"
  }, [product])

  const faqItems = useMemo(() => {
    let items: { q: string; a: string }[] = []

    const commonFaqs = [
      { q: "What is the return policy?", a: "Returns: 15-day return policy applicable for defective or wrong product delivery." },
      { q: "Is cash on delivery available?", a: "No, We do not offer Cash on Delivery (COD) at this time." },
      { q: "How do I track my order?", a: "Once your order is shipped, you will receive a tracking link via SMS and email. You can also track your order from the Track Order section." },
      { q: "Is it environment friendly?", a: "Absolutely. Our products use eco-certified, non-toxic ingredients safe for daily use." }
    ]

    if (categoryType === "insoles") {
      items = [
        { q: "How do I use shoe insoles?", a: "Remove the existing insole, align it with the new insole, trim if required, and insert it into the shoe." },
        { q: "What are shoe insoles used for?", a: "Insoles provide cushioning, comfort, and support while walking or standing." },
        { q: "Can insoles help reduce foot fatigue?", a: "Yes, cushioned insoles absorb shock and reduce pressure on feet." },
        { q: "Can insoles be trimmed to size?", a: "Yes, most insoles can be trimmed to match the shape of your shoe." },
        { q: "How long do insoles last?", a: "Depending on usage, insoles typically last 3–6 months." },
        { q: "Are insoles suitable for sports shoes?", a: "Yes, insoles can be used in sneakers, sports shoes, and casual footwear to provide extra shock absorption and stability." },
        ...commonFaqs
      ]
    } else if (categoryType === "accessories") {
      items = [
        { q: "Can I use a suede brush on leather shoes?", a: "No. Suede brushes are specifically designed for suede and nubuck materials. For leather shoes, use a polish brush or soft cloth." },
        { q: "What is a suede brush used for?", a: "A suede brush helps clean suede and nubuck materials and restore their natural texture." },
        { q: "How often should I brush suede shoes?", a: "Light brushing after every few uses helps maintain suede texture." },
        { q: "What is a shoe polish brush used for?", a: "A polish brush helps spread shoe cream or polish evenly on leather shoes." },
        { q: "Do your products work on bags and accessories?", a: "Yes, many cleaners, brushes, and trees can also be used on leather bags, wallets, belts, and jackets." },
        { q: "Are shoe care accessories safe to use?", a: "Yes, our products are tested for safety and performance and are suitable for regular use on shoes and accessories." },
        ...commonFaqs
      ]
    } else if (categoryType === "foot-care") {
      items = [
        { q: "Is the nail clipper made of stainless steel?", a: "Yes, our nail clippers are typically made with high-quality stainless steel for durability and long-lasting sharpness." },
        { q: "How should I clean the nail clipper?", a: "After use, wipe the clipper with a clean cloth or disinfectant wipe to maintain hygiene." },
        { q: "Can nail clippers cause nail damage?", a: "No, when used properly, clean sharp nail clippers help maintain healthy nails and prevent breakage or splitting." },
        { q: "Is pumice stone safe for sensitive skin?", a: "Yes, but it should be used gently with warm water to avoid skin irritation." },
        { q: "How do I clean a pumice stone?", a: "Rinse it with warm water after each use and allow it to dry completely." },
        { q: "Can pumice stones remove deep calluses?", a: "Pumice stones help reduce mild to moderate calluses. Regular gentle use helps soften and smooth skin." },
        ...commonFaqs
      ]
    } else {
      items = [
        { q: "Can I use this on all materials?", a: "Yes, our formula is safe for all smooth and treated leather, suede, and fabric materials." },
        { q: "How often should I use this product?", a: "We recommend once a week for regular maintenance, or as needed based on wear frequency." },
        { q: "Is it environment friendly?", a: "Absolutely. Our products use eco-certified, non-toxic ingredients safe for daily use." },
        { q: "What is the return policy?", a: "Returns: 15-day return policy applicable for defective or wrong product delivery." },
        { q: "Is cash on delivery available?", a: "No, We do not offer Cash on Delivery (COD) at this time." },
        { q: "How do I track my order?", a: "Once your order is shipped, you will receive a tracking link via SMS and email. You can also track your order from the Track Order section." },
        { q: "Are Pro Care products safe for all shoe types?", a: "Yes, our products are specially formulated to be gentle on all shoe materials including leather, canvas, suede, and synthetic fabrics." },
      ]
    }

    if (metadata?.suitable_for) {
      const sfText = typeof metadata.suitable_for === 'string'
        ? metadata.suitable_for
        : Array.isArray(metadata.suitable_for)
          ? metadata.suitable_for.join(', ')
          : JSON.stringify(metadata.suitable_for);
      const suitableQuestion = {
        q: "What materials or shoe types is this product suitable for?",
        a: sfText.replace(/\*\*/g, '')
      }
      const targetIdx = items.length >= 3 ? 3 : items.length
      items.splice(targetIdx, 0, suitableQuestion)
    }

    return items
  }, [categoryType, metadata?.suitable_for])

  return (
    <div style={{ ...(s.container as any), overflowAnchor: 'none' }} className="font-sans">
      <MetaViewContentTracker title={title} id={selectedVariant?.id || product.id} value={selectedPrice?.calculated_price_number || 0} />
      {metadata.rating ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org/",
              "@type": "Product",
              name: product.title,
              image: images?.[0]?.url,
              description: product.description || product.title,
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(metadata.rating) || 5,
                reviewCount: parseInt(String(metadata.review_count || metadata.rating_count || "100"), 10) || 100,
                bestRating: "5",
                worstRating: "1",
              },
            }),
          }}
        />
      ) : null}
      <div style={s.inner as any}>
        <div style={s.breadcrumb as any}>
          <LocalizedClientLink href="/" className="hover:text-black">Home</LocalizedClientLink>
          <span className="mx-2">/</span>
          <span className="text-black font-semibold">{breadcrumbName}</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-12 mt-4">
          <div className="block lg:hidden w-full">
            <div className="text-[10px] text-gray-400 font-bold tracking-widest uppercase mb-2">Home / {title}</div>
            <p role="heading" aria-level={descriptionH1 ? 2 : 1} className="text-3xl font-semibold mb-2 text-black">{title}</p>
            {metadata.rating ? (
              <div className="mb-3">
                <StarRating 
                  rating={metadata.rating} 
                  count={metadata.review_count || metadata.rating_count} 
                  size="md" 
                  showVerified 
                />
              </div>
            ) : null}
            {/* Tagline / Subtitle commented out temporarily until client provides taglines for all products */}
            {/* {!isSingleDefaultVariant && <p className="text-sm text-gray-500 font-medium">{subtitle}</p>} */}
            {(product?.categories ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {(product.categories ?? []).map((cat: any) => (
                  <LocalizedClientLink
                    key={cat.id}
                    href={`/categories/${cat.handle}`}
                    className="inline-flex items-center gap-1 bg-[#f0faf9] border border-[#00b5a4]/30 text-[#00b5a4] text-[11px] font-bold px-3 py-1 rounded-full hover:bg-[#00b5a4] hover:text-white transition-all"
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"/></svg>
                    {cat.name}
                  </LocalizedClientLink>
                ))}
              </div>
            )}
          </div>

          <div className="w-full lg:w-[46%] min-w-0 relative z-10">
            <ImageGallery
              images={images}
              videos={(metadata.youtube_videos || metadata.youtube_video_urls || []) as string[]}
              discountPercentage={discountPercentage}
            />
          </div>

          <div className="w-full lg:flex-1 shrink-0">
            <div className="bg-white rounded-2xl p-4 sm:p-6 lg:p-8 shadow-sm border border-gray-100">
              <div className="hidden lg:block">
                <div className="text-[10px] text-gray-400 font-bold tracking-widest uppercase mb-3">Home / {title}</div>
                {descriptionH1 ? (
                  <h2 className="text-3xl font-semibold mb-2 text-black">{title}</h2>
                ) : (
                  <h1 className="text-3xl font-semibold mb-2 text-black">{title}</h1>
                )}
                {metadata.rating ? (
                  <div className="mb-3">
                    <StarRating 
                      rating={metadata.rating} 
                      count={metadata.review_count || metadata.rating_count} 
                      size="md" 
                      showVerified 
                    />
                  </div>
                ) : null}
                {/* Tagline / Subtitle commented out temporarily until client provides taglines for all products */}
            {/* {!isSingleDefaultVariant && <p className="text-sm text-gray-500 mb-3 font-medium">{subtitle}</p>} */}
                {(product?.categories ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-5">
                    {(product.categories ?? []).map((cat: any) => (
                      <LocalizedClientLink
                        key={cat.id}
                        href={`/categories/${cat.handle}`}
                        className="inline-flex items-center gap-1 bg-[#f0faf9] border border-[#00b5a4]/30 text-[#00b5a4] text-[11px] font-bold px-3 py-1 rounded-full hover:bg-[#00b5a4] hover:text-white transition-all"
                      >
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"/></svg>
                        {cat.name}
                      </LocalizedClientLink>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-baseline gap-4 mb-1">
                {product && <ProductPrice product={product} variant={selectedVariant} />}
              </div>
              <p className="text-sm text-black mb-4">(Inclusive of all taxes)</p>

              <div className="mb-6">
                {isSingleDefaultVariant || (product?.variants?.length === 1) ? (
                  hasGenuineSize ? (
                    <div>
                      <div className="text-xs font-bold mb-3 uppercase tracking-widest text-gray-500">Size</div>
                      <div className="inline-flex items-center border-2 border-black rounded-full px-5 py-2 bg-white">
                        <span className="text-sm font-bold text-black">{sizeDisplay}</span>
                      </div>
                    </div>
                  ) : null
                ) : (product?.options || []).filter(opt => isGenuineOption(opt, product)).length > 0 ? (
                  (product?.options || []).filter(opt => isGenuineOption(opt, product)).map((option) => (
                    <div key={option.id} className="mb-4">
                      <OptionSelect
                        option={option as any}
                        current={options[option.id]}
                        updateOption={setOptionValue}
                        title={option.title ?? ""}
                        disabled={isAdding}
                        product={product}
                        colorHexMap={
                          (option.title?.toLowerCase() === "color" &&
                            (metadata.color_hex_map as Record<string, string>)) ||
                          undefined
                        }
                      />
                    </div>
                  ))
                ) : null}
              </div>

              <div className={clx("flex items-center border border-gray-200 rounded-full w-max mb-6", !inStock && "opacity-40 pointer-events-none")}>
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-black font-bold"
                  disabled={!inStock}
                >−</button>
                <div className="w-10 text-center text-sm font-bold">{quantity}</div>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-black font-bold"
                  disabled={!inStock}
                >+</button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <Button
                  variant="primary"
                  className={clx("!w-full", !inStock && "!bg-gray-200 !text-gray-400 !border-gray-200 !cursor-not-allowed shadow-none hover:!bg-gray-200")}
                  onClick={handleBuyNow}
                  onMouseEnter={() => router.prefetch("/checkout?step=address")}
                  onTouchStart={() => router.prefetch("/checkout?step=address")}
                  disabled={isAdding || isBuying || !inStock}
                >
                  {isBuying ? "Processing..." : inStock ? "Buy Now" : "Out of Stock"}
                </Button>
                <Button
                  variant="secondary"
                  className={clx("!w-full", !inStock && "!bg-gray-100 !text-gray-400 !border-gray-200 !cursor-not-allowed shadow-none hover:!bg-gray-100")}
                  disabled={isAdding || isBuying || !inStock}
                  onClick={handleAddToCart}
                >
                  {isAdding ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}
                </Button>
              </div>

              <div className="flex items-center justify-center gap-2 bg-gray-50 border border-gray-200 text-black text-[13px] uppercase tracking-widest font-bold text-center py-3 rounded-xl mb-6">
                <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" /></svg>
                Delivery in 5–6 business days
              </div>

              {/* FEATURE ICONS */}
              {(() => {
                const ICON_SVGS: Record<string, string> = {
                  shipping:   '<path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" strokeLinecap="round" strokeLinejoin="round"/>',
                  return:     '<path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>',
                  eco:        '<path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/>',
                  natural:    '<path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>',
                  refillable: '<path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"/>',
                  organic:    '<path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"/>',
                  kit:        '<path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/>',
                  star:       '<path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"/>',
                  award:      '<path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0"/>',
                  lock:       '<path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/>',
                  truck:      '<path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/>',
                  gift:       '<path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 1014.25 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 119.75 7.5H12m0 0H8.625M12 7.5h3.375m0 0a3 3 0 013 3v1.5M8.625 7.5a3 3 0 00-3 3v1.5m12.75 0h-12m12 0a3 3 0 013 3v1.5m-15.75-3v-1.5m0 4.5v-1.5"/>',
                  leaf:       '<path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m0 0C7.857 5.25 4.5 8.607 4.5 12.75c0 2.588 1.276 4.875 3.234 6.277A9.015 9.015 0 0012 20.25a9.015 9.015 0 004.266-1.223C18.224 17.625 19.5 15.338 19.5 12.75 19.5 8.607 16.143 5.25 12 5.25z"/>',
                  thumb:      '<path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75A2.25 2.25 0 0116.5 4.5c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23H5.904M14.25 9h2.25M5.904 18.75c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 01-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 10.203 4.167 9.75 5 9.75h1.053c.472 0 .745.556.5.96a8.958 8.958 0 00-1.302 4.665c0 1.194.232 2.333.654 3.375z"/>',
                }
                const defaultBadges = [
                  { iconId: "shipping", label: "Free Shipping" },
                  { iconId: "return",   label: "15 Day Return" },
                  { iconId: "eco",      label: "Eco Friendly" },
                  { iconId: "kit",      label: "Complete Kit" },
                ]
                let activeBadges = defaultBadges
                if (metadata.product_badges) {
                  try {
                    const parsed = typeof metadata.product_badges === "string"
                      ? JSON.parse(metadata.product_badges)
                      : metadata.product_badges
                    if (Array.isArray(parsed) && parsed.length === 4) activeBadges = parsed
                  } catch {}
                }
                return (
                  <div className="flex justify-between items-start py-4 border-t border-b border-gray-200 mb-5 w-full gap-1">
                    {activeBadges.map((badge: { iconId: string; label: string; iconUrl?: string }, idx: number) => {
                      let displayLabel = badge.label || "";
                      const lower = displayLabel.trim().toLowerCase();
                      if (lower.includes("return")) {
                        displayLabel = "15 Day Return";
                      } else if (lower.includes("carnauba") || lower === "contain high quality" || lower.includes("contain high quality")) {
                        displayLabel = "High Quality Carnauba Wax";
                      } else if (lower.includes("effective clean")) {
                        displayLabel = "Effective Cleaning Agent";
                      } else if (lower.includes("fungi") || lower.includes("bacteria")) {
                        displayLabel = "Helps Fight Fungi & Bacteria";
                      } else if (lower.includes("trapped dust")) {
                        displayLabel = "Remove Trapped Dust";
                      } else if (lower.includes("feet into") || lower.includes("slide feet")) {
                        displayLabel = "Easy Foot Slide";
                      } else if (lower.includes("original") && lower.includes("shape")) {
                        displayLabel = "Maintains Original Shape";
                      } else if (lower.includes("callus")) {
                        displayLabel = "Remove Callus & Dead Skin";
                      } else if (lower.includes("coarse") && lower.includes("fine")) {
                        displayLabel = "Coarse & Fine Filing";
                      } else if (lower.includes("chromium")) {
                        displayLabel = "Chromium Plated Finish";
                      } else if (lower.includes("horse") && lower.includes("hair")) {
                        displayLabel = "Genuine Horse Hair Bristles";
                      } else if (lower.includes("high quality bristle")) {
                        displayLabel = "High Quality Bristles";
                      } else if (lower.includes("high quality wood")) {
                        displayLabel = "High Quality Wood";
                      } else if (lower.includes("high grade steel")) {
                        displayLabel = "High Grade Steel";
                      } else if (lower.includes("multi-purpose") || lower.includes("multi purpose")) {
                        displayLabel = "Multi Purpose";
                      } else if (lower.includes("long lasting freshness")) {
                        displayLabel = "Long Lasting Freshness";
                      } else if (lower.includes("cedar") && lower.includes("wood")) {
                        displayLabel = "Natural Cedar Wood";
                      } else if (lower.includes("lotus") && lower.includes("wood")) {
                        displayLabel = "Natural Lotus Wood";
                      } else if (lower.includes("beech") && lower.includes("wood")) {
                        displayLabel = "Beech Wood";
                      } else if (lower.includes("buffer")) {
                        displayLabel = "Nail Buffer";
                      } else if (lower.includes("anti-slip") || lower.includes("anti slip")) {
                        displayLabel = "Anti-Slip Handle";
                      }
                      
                      let mappedIconUrl = badge.iconUrl;
                      if (!mappedIconUrl) {
                        const rawLabel = (displayLabel || "").trim();
                        const rawId = (badge.iconId || "").trim();
                        const normLabel = normalizeBadgeString(rawLabel);
                        const normId = normalizeBadgeString(rawId);

                        // 1. Direct match on AVAILABLE_BADGES by label, id, or imgFile
                        const directMatch = AVAILABLE_BADGES.find(
                          b => b.label.toLowerCase() === rawLabel.toLowerCase() ||
                               (b.id && b.id.toLowerCase() === rawId.toLowerCase()) ||
                               b.imgFile.replace(".png", "").toLowerCase() === rawId.toLowerCase()
                        );

                        if (directMatch) {
                          mappedIconUrl = `/images/icons/${directMatch.imgFile}`;
                        } else {
                          // 2. Match on normalized label or ID
                          const normMatch = AVAILABLE_BADGES.find(
                            b => normalizeBadgeString(b.label) === normLabel ||
                                 (b.id && normalizeBadgeString(b.id) === normId) ||
                                 normalizeBadgeString(b.imgFile.replace(".png", "")) === normId ||
                                 normalizeBadgeString(b.imgFile.replace(".png", "")) === normLabel
                          );

                          if (normMatch) {
                            mappedIconUrl = `/images/icons/${normMatch.imgFile}`;
                          } else {
                            // 3. Fuzzy fallback logic for edge cases
                            if (normLabel.includes("effective") || normId.includes("effective")) {
                              mappedIconUrl = "/images/icons/effective-cleaning-agent.png";
                            } else if (normLabel.includes("european exper") || normLabel.includes("europe") || normId.includes("europ")) {
                              mappedIconUrl = "/images/icons/europian-experts.png";
                            } else if (normLabel.includes("callus") || normLabel.includes("dead skin") || normId.includes("callus")) {
                              mappedIconUrl = "/images/icons/remove-callus-and-dead-skin.png";
                            } else if (normLabel.includes("roller") || normId.includes("roller")) {
                              mappedIconUrl = normLabel.includes("2") ? "/images/icons/pack-of-2-roller.png" : "/images/icons/replacable-rollers.png";
                            } else if (normLabel.includes("color refresh") || normId.includes("color")) {
                              mappedIconUrl = "/images/icons/color-refreshing.png";
                            } else if (normLabel.includes("fungi") || normId.includes("fungi")) {
                              mappedIconUrl = "/images/icons/helps-fight-fungi-and-bacteria.png";
                            } else if (normLabel.includes("freshness") || normId.includes("freshness")) {
                              mappedIconUrl = "/images/icons/long-lasting-freshness.png";
                            } else if (normLabel.includes("clean") || normId.includes("clean")) {
                              mappedIconUrl = "/images/icons/cleaning.png";
                            } else if (normLabel.includes("shine") || normId.includes("shine")) {
                              mappedIconUrl = "/images/icons/shine.png";
                            } else if (normLabel.includes("protect") || normId.includes("protect")) {
                              mappedIconUrl = "/images/icons/protect.png";
                            } else if (normLabel.includes("water protect") || normId.includes("water-protect")) {
                              mappedIconUrl = "/images/icons/water-protection.png";
                            } else if (normLabel.includes("carnauba") || normLabel.includes("bristle") || normLabel.includes("steel") || normId === "contain-high-quality") {
                              mappedIconUrl = "/images/icons/contain-high-quality.png";
                            } else if (rawId && rawId.length > 2 && !ICON_SVGS[rawId] && rawId !== "check") {
                              const candidateFile = rawId.endsWith(".png") ? rawId : `${rawId}.png`;
                              if (AVAILABLE_ICON_FILES.has(candidateFile)) {
                                mappedIconUrl = `/images/icons/${candidateFile}`;
                              }
                            }
                          }
                        }
                      }

                      const finalIconSource = mappedIconUrl || badge.iconId;
                      const isImage = Boolean(finalIconSource && (finalIconSource.startsWith("/") || finalIconSource.includes(".")));
                      const words = displayLabel.trim().split(/\s+/).filter(Boolean);
                      const hasMoreThanTwoWords = words.length > 2;

                      return (
                        <div key={idx} className="text-center flex flex-col items-center flex-1 min-w-0">
                          <div className="w-[58px] h-[58px] sm:w-[70px] sm:h-[70px] shrink-0 rounded-full bg-white flex items-center justify-center text-black border border-gray-300 overflow-hidden mx-auto shadow-xs">
                            {isImage ? (
                              <img 
                                src={finalIconSource} 
                                alt={displayLabel} 
                                width={48}
                                height={48}
                                className="w-[38px] h-[38px] sm:w-[48px] sm:h-[48px] object-contain"
                                onError={(e) => {
                                  const target = e.currentTarget;
                                  if (!target.src.includes('cleaning.png')) {
                                    target.src = '/images/icons/cleaning.png';
                                  }
                                }}
                              />
                            ) : (
                              <svg width="26" height="26" className="sm:w-[32px] sm:h-[32px]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"
                                dangerouslySetInnerHTML={{ __html: ICON_SVGS[badge.iconId] || ICON_SVGS["shipping"] }} />
                            )}
                          </div>
                          <div className="w-full mt-1.5 h-[36px] sm:h-[40px] flex items-center justify-center">
                            <span 
                              className={`font-bold text-black uppercase text-center px-0.5 ${
                                hasMoreThanTwoWords
                                  ? "text-[7.2px] sm:text-[8px] leading-[1.1] tracking-tighter sm:tracking-tight"
                                  : "text-[8.5px] sm:text-[9.5px] leading-[1.2] tracking-wider"
                              }`}
                            >
                              {displayLabel}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}

              {/* ACCORDIONS — overflow-anchor:none prevents browser scroll-anchoring from
                  jumping to the "How It Works" section when an accordion expands */}
              <div className="space-y-0 border border-gray-200 rounded-xl overflow-hidden" style={{ overflowAnchor: 'none' }}>
                <div className="border-b border-gray-200">
                  <div
                    className="flex justify-between items-center font-semibold text-sm cursor-pointer px-3 py-4 hover:bg-gray-50 text-black"
                    onClick={() => toggleAccordion("description")}
                  >
                    <span>Product Description</span>
                    <svg className={`w-4 h-4 transition-transform text-gray-400 flex-shrink-0 ${activeAccordion === "description" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </div>
                  {activeAccordion === "description" && (
                    <div className="pl-4 pr-2 pb-4 text-black text-sm leading-relaxed">
                      {descriptionH1 ? (
                        <h1 className="text-base font-semibold text-black mb-2">{descriptionH1}</h1>
                      ) : null}
                      <p className="mb-3">{String(product.description || '').replace(/\*\*/g, '').replace(/ {2,}/g, ' ')}</p>
                      {metadata.key_benefits && (
                        <div className="space-y-3 mt-3">
                          {parseLines(metadata.key_benefits).map((line: string, i: number) => {
                            let rawLine = String(line || '').replace(/^[-•*]\s*/, '').replace(/^\d+\.\s*/, '').trim();
                            if (!rawLine) return null;

                            // Handle Markdown bold syntax: **Heading**: Description or **Heading**
                            const boldMatch = rawLine.match(/^\*\*(.*?)\*\*\s*(?::|–|-)?\s*(.*)$/);
                            if (boldMatch) {
                              const heading = boldMatch[1].trim();
                              const rest = boldMatch[2].trim();
                              return (
                                <div key={i} className="text-sm text-black">
                                  <strong className="font-bold block text-gray-900 mb-0.5">{heading}</strong>
                                  {rest ? <span className="text-gray-600 block leading-relaxed">{rest}</span> : null}
                                </div>
                              );
                            }

                            // Handle Colon separator: Heading: Description
                            const colonIndex = rawLine.indexOf(':');
                            if (colonIndex > 0 && colonIndex < 60) {
                              const heading = rawLine.substring(0, colonIndex).trim();
                              const rest = rawLine.substring(colonIndex + 1).trim();
                              return (
                                <div key={i} className="text-sm text-black">
                                  <strong className="font-bold block text-gray-900 mb-0.5">{heading}</strong>
                                  {rest ? <span className="text-gray-600 block leading-relaxed">{rest}</span> : null}
                                </div>
                              );
                            }

                            // Handle Dash separator: Heading – Description
                            const dashMatch = rawLine.match(/\s+-\s+|\s*–\s*|\s*—\s*/);
                            if (dashMatch && typeof dashMatch.index === "number" && dashMatch.index > 0 && dashMatch.index < 60) {
                              const heading = rawLine.substring(0, dashMatch.index).trim();
                              const rest = rawLine.substring(dashMatch.index + dashMatch[0].length).trim();
                              return (
                                <div key={i} className="text-sm text-black">
                                  <strong className="font-bold block text-gray-900 mb-0.5">{heading}</strong>
                                  {rest ? <span className="text-gray-600 block leading-relaxed">{rest}</span> : null}
                                </div>
                              );
                            }

                            // Standalone Heading Line (Short line under 70 chars, doesn't end with sentence punctuation)
                            const isStandaloneHeading = rawLine.length <= 70 && !/[.!?]$/.test(rawLine);
                            if (isStandaloneHeading) {
                              return (
                                <strong key={i} className="font-bold block text-gray-900 mt-2 mb-0.5 text-sm">
                                  {rawLine}
                                </strong>
                              );
                            }

                            // Regular Explanation / Description Line
                            return (
                              <p key={i} className="text-sm text-gray-600 leading-relaxed mb-2">{rawLine}</p>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {mergedSpecifications && Object.keys(mergedSpecifications).length > 0 && (
                  <div className="border-b border-gray-200">
                    <div
                      className="flex justify-between items-center font-semibold text-sm cursor-pointer px-3 py-4 hover:bg-gray-50 text-black"
                      onClick={() => toggleAccordion("specs")}
                    >
                      <span>Specifications</span>
                      <svg className={`w-4 h-4 transition-transform text-gray-400 flex-shrink-0 ${activeAccordion === "specs" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </div>
                    {activeAccordion === "specs" && (
                      <div className="pl-4 pr-2 pb-4">
                        <table className="w-full text-sm text-left">
                          <tbody>
                            {Object.entries(mergedSpecifications).map(([key, value], i) => (
                              <tr key={i} className="border-b border-gray-50 last:border-0">
                                <td className="py-2 font-semibold text-black uppercase text-xs tracking-wide w-1/3">{key}</td>
                                <td className="py-2 text-black">{String(value || '').replace(/ {2,}/g, ' ')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
                <div className="border-b border-gray-200">
                  <div
                    className="flex justify-between items-center font-semibold text-sm cursor-pointer px-3 py-4 hover:bg-gray-50 text-black"
                    onClick={() => toggleAccordion("how")}
                  >
                    <span>How To Use</span>
                    <svg className={`w-4 h-4 transition-transform text-gray-400 flex-shrink-0 ${activeAccordion === "how" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </div>
                  {activeAccordion === "how" && (
                    <div className="pl-4 pr-2 pb-4 space-y-4">
                      {howToUseSteps.length > 0 ? (
                        howToUseSteps.map((step, i) => (
                          <div key={i}>
                            <p className="text-sm text-black leading-relaxed">
                              <strong className="font-bold text-black">Step {step.stepNum}:</strong>{" "}
                              {step.description}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 italic">No data available</p>
                      )}
                    </div>
                  )}
                </div>
                <div className="border-b border-gray-200">
                  <div
                    className="flex justify-between items-center font-semibold text-sm cursor-pointer px-3 py-4 hover:bg-gray-50 text-black"
                    onClick={() => toggleAccordion("shipping")}
                  >
                    <span>Shipping & Returns</span>
                    <svg className={`w-4 h-4 transition-transform text-gray-400 flex-shrink-0 ${activeAccordion === "shipping" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </div>
                  {activeAccordion === "shipping" && (
                    <div className="pl-4 pr-2 pb-4 space-y-2 text-sm text-black">
                      <div><strong>Delivery:</strong> Ships within 5–6 business days across India.</div>
                      <div><strong>Free Delivery:</strong> On all orders above ₹{threshold}.</div>
                      <div><strong>Cash on Delivery:</strong> No, Cash on Delivery (COD) is not available at this time.</div>
                      <div><strong>Returns:</strong> 15-day return policy applicable for defective or wrong product delivery.</div>
                      <div><strong>Packaging:</strong> Securely packed to prevent transit damage.</div>
                    </div>
                  )}
                </div>
                {!metadata.product_specifications && (
                  <div className="border-b border-gray-200">
                    <div
                      className="flex justify-between items-center font-semibold text-sm cursor-pointer px-3 py-4 hover:bg-gray-50 text-black"
                      onClick={() => toggleAccordion("manufacturer")}
                    >
                      <span>Manufacturer Details</span>
                      <svg className={`w-4 h-4 transition-transform text-gray-400 flex-shrink-0 ${activeAccordion === "manufacturer" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </div>
                    {activeAccordion === "manufacturer" && (
                      <div className="pl-4 pr-2 pb-4 text-sm text-black space-y-2">
                        <div><strong>Company:</strong> M V SHOE CARE PVT LTD</div>
                        <div><strong>Address:</strong> A-13, SECTOR-59, NOIDA, UTTAR PRADESH – 201301, INDIA</div>
                        <div><strong>Contact:</strong> +91-120-429-9685</div>
                        <div><strong>Email:</strong> customercare@mvscindia.com</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* HOW IT WORKS */}
      {(() => {
        const steps = howToUseSteps;
        let useStatic = true;
        
        if (steps.length >= 3 && !String(product.metadata?.how_to_use || "").includes("Word Doc shared")) {
          useStatic = false;
        }        return (
          <section style={s.howSection as any}>
            <div style={s.inner as any}>
              <div className="text-center mb-12">
                <h2 className="text-3xl font-semibold mb-2 text-black">How It Works</h2>
                <p className="text-gray-500 text-sm tracking-wide">Follow these simple steps for perfect results</p>
              </div>
              <div className="relative">
                {/* Prev button (visible on mobile and desktop) */}
                {(steps.length > 1 || useStatic) && (
                  <button
                    onClick={() => {
                      const stepW = typeof window !== 'undefined' && window.innerWidth < 640 ? window.innerWidth * 0.84 : 375
                      howScrollRef.current?.scrollBy({ left: -stepW, behavior: 'smooth' })
                    }}
                    className="flex absolute left-1 sm:-left-5 top-[120px] sm:top-[140px] z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/95 border border-gray-200 shadow-md items-center justify-center hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
                    aria-label="Previous step"
                  >
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                  </button>
                )}
                <div
                  ref={howScrollRef}
                  onScroll={(e) => {
                    const el = e.currentTarget
                    const card = el.querySelector('.how-step-card') as HTMLElement | null
                    const width = card ? card.offsetWidth + 16 : 320
                    setActiveHowStep(Math.round(el.scrollLeft / width))
                  }}
                  style={{ overflowX: 'auto', textAlign: 'center', scrollbarWidth: 'none', msOverflowStyle: 'none', paddingBottom: '16px', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
                >
                  <div className="snap-x snap-mandatory flex gap-4 sm:gap-8 text-left px-2 sm:px-0">
                    {!useStatic ? (
                      steps.map((step, index) => {
                        let stepImgUrl = ""
                        let folder = metadata.how_to_use_folder as string | undefined
                        if (!folder) {
                          const handle = (product.handle || "").toLowerCase()
                          if (handle.includes("shoe-cream-with-applicator")) folder = "shoe-cream-with-applicator"
                          else if (handle.includes("shoe-cream") || handle.includes("black-shoe-cream")) folder = "black-shoe-cream"
                          else if (handle.includes("self-shine") && !handle.includes("instant-shine")) folder = "brown-self-shine"
                          else if (handle.includes("easy-care")) folder = "easy-care-combo-pack-neutral"
                          else if (handle.includes("foam-cleaner") || (handle.includes("foam") && !handle.includes("insole"))) folder = "foam-cleaner"
                          else if (handle.includes("hydroshield")) folder = "hydroshield"
                          else if (handle.includes("moisturizer")) folder = "leather-moisturizer"
                          else if (handle.includes("naivy-white") || handle.includes("navy-white")) folder = "navy-white"
                          else if (handle.includes("perfect-clean-gel")) folder = "perfect-clean-gel"
                          else if (handle.includes("shampoo") || handle.includes("power-cleaning")) folder = "power-cleaning-shampoo"
                          else if (handle.includes("premium-shoe-care-kit")) folder = "premium-shoe-care-kit"
                          else if (handle.includes("premium-sneaker-care-kit")) folder = "premium-sneaker-care-kit"
                          else if (handle.includes("shoe-deo") || handle.includes("deo")) folder = "shoe-deo"
                          else if (handle.includes("sports-sneaker-cleaning") || handle.includes("sports-and-sneaker")) folder = "sports-and-sneaker-cleaning"
                          else if (handle.includes("suede-n-nubuck-kit")) folder = "suede-n-nubuck-kit"
                          else if (handle.includes("suede-2in1") || handle.includes("suede-n-nubuck-2in1")) folder = "suede-n-nubuck-2in1"
                          else if (handle.includes("suede-and-nubuck-renovator") || handle.includes("suede-n-nubuck")) folder = "suede-n-nubuck-renovator"
                          else if (handle === "pro-sneaker-cleaning-kit" || handle === "sneaker-cleaning-kit" || handle === "pro-gold-sneaker-cleaning-kit-shampoo-mini-brush" || handle.includes("sneaker-cleaning-kit")) folder = "sneaker-cleaning-kit"
                          else if (handle === "pro-gold-sneaker-wipes-pack-of-30-kit" || handle.includes("sneaker-wipes-pack-of-30-kit") || handle.includes("sneaker-wipes-kit")) folder = "sneaker-wipes-pack-of-30-kit"
                          else if (handle === "pro-gold-sneaker-wipes-pack-of-30" || handle === "sneaker-wipes" || handle.includes("sneaker-wipes")) folder = "sneaker-wipes"
                          else if (handle.includes("cricket")) folder = "active-cricket"
                          else if (handle.includes("cycling")) folder = "active-cycling"
                          else if (handle.includes("running")) folder = "active-running"
                          else if (handle.includes("application-brush")) folder = "application-brush"
                          else if (handle.includes("brush-pumice") || handle.includes("brush-and-pumice")) folder = "brush-and-pumice-combo"
                          else if (handle.includes("air-walk")) folder = "comfort-air-walk-gel"
                          else if (handle.includes("comfort-gel")) folder = "comfort-gel-foot-bed"
                          else if (handle.includes("double-sided")) folder = "double-sided-foot-file-purple"
                          else if (handle.includes("dual-action")) folder = "dual-action-foot-file-turqouise"
                          else if (handle.includes("aloe-vera")) folder = "ease-aloe-vera"
                          else if (handle.includes("pacific-blue")) folder = "ease-pacific-blue"
                          else if (handle.includes("ease-soft")) folder = "ease-soft"
                          else if (handle.includes("heel-lovers")) folder = "gel-comfort-heel-lovers"
                          else if (handle.includes("heel-pad")) folder = "gel-comfort-heel-pad"
                          else if (handle.includes("gloss-brush")) folder = "gloss-brush"
                          else if (handle.includes("heel-liner")) folder = "heel-liner"
                          else if (handle.includes("horse-hair")) folder = "horse-hair-brush"
                          else if (handle.includes("instant-shine")) folder = "instant-shine"
                          else if (handle.includes("loving-my-bag")) folder = "loving-my-bag-kit"
                          else if (handle.includes("pedi-roller-pack")) folder = "pedi-roller-pack"
                          else if (handle.includes("magic-pedi")) folder = "magic-pedi"
                          else if (handle.includes("memory-foam")) folder = "memory-foam"
                          else if (handle.includes("nail-buffer")) folder = "nail-buffer"
                          else if (handle.includes("nail-clipper")) folder = "nail-clipper"
                          else if (handle.includes("nail-file") || handle.includes("nail-filer")) folder = "nail-file"
                          else if (handle.includes("shoe-horn")) folder = "shoe-horn-metal-52-cm"
                          else if (handle.includes("smooth-feet")) folder = "smooth-feet-pumice"
                          else if (handle.includes("suede-brush")) folder = "suede-brush"
                        }

                        const metaImages = metadata.how_to_use_images
                        if (Array.isArray(metaImages) && metaImages[index]) {
                          stepImgUrl = metaImages[index]
                        } else if (typeof metaImages === 'string') {
                          try {
                            const arr = JSON.parse(metaImages)
                            if (arr[index]) stepImgUrl = arr[index]
                          } catch {}
                        }

                        if (!stepImgUrl) {
                          if (folder) {
                            const assetInfo = HOW_TO_USE_ASSETS[folder]
                            const stepNum = index + 1
                            const isRecommended = (step.title || "").toLowerCase().includes("recommend")
                            if (assetInfo) {
                              if ((isRecommended || stepNum > assetInfo.maxStep) && assetInfo.hasRecommended) {
                                stepImgUrl = `/images/how-to-use/${folder}/recommended.png`
                              } else if (assetInfo.maxStep > 0) {
                                const clampedStep = stepNum <= assetInfo.maxStep ? stepNum : ((index % assetInfo.maxStep) + 1)
                                stepImgUrl = `/images/how-to-use/${folder}/step-${clampedStep}.png`
                              } else {
                                stepImgUrl = `${imgBase}how${(index % 4) + 1}.png`
                              }
                            } else {
                              stepImgUrl = `/images/how-to-use/${folder}/step-${stepNum}.png`
                            }
                          } else {
                            stepImgUrl = `${imgBase}how${(index % 4) + 1}.png`
                          }
                        }

                        return (
                          <div key={index} className="how-step-card text-left flex-shrink-0 w-[84vw] max-w-[343px] sm:w-[343px] snap-center sm:snap-start select-none">
                            <div className="h-[260px] sm:h-[280px] bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center mb-4 sm:mb-6 overflow-hidden relative group p-0">
                              <img
                                src={stepImgUrl}
                                alt={step.title || `Step ${step.stepNum}`}
                                className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                                onError={(e) => {
                                  // Fallback if specific step image doesn't exist
                                  const target = e.target as HTMLImageElement
                                  if (folder && !target.src.includes("recommended.png") && !target.src.includes("product-detail-images")) {
                                    target.src = `/images/how-to-use/${folder}/recommended.png`
                                  } else if (!target.src.includes("product-detail-images") && !target.src.includes("landing-page-images")) {
                                    target.src = `${imgBase}how${(index % 4) + 1}.png`
                                  }
                                }}
                              />
                              <div className="absolute top-4 left-4 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold shadow-lg">
                                {step.stepNum}
                              </div>
                            </div>
                            <h3 className="font-semibold text-base mb-1 text-black">
                              {step.title || `Step ${step.stepNum}`}
                            </h3>
                            <p className="text-xs text-gray-500 leading-relaxed">
                              {step.description}
                            </p>
                          </div>
                        )
                      })
                    ) : (
                      <>
                        <div className="how-step-card text-left flex-shrink-0 w-[84vw] max-w-[343px] sm:w-[343px] snap-center sm:snap-start select-none">
                          <div className="h-[260px] sm:h-[280px] bg-transparent rounded-2xl sm:rounded-3xl border border-gray-100 flex flex-col items-center justify-center mb-4 sm:mb-6 overflow-hidden relative group p-0">
                            <img src="/images/product-detail-images/how1.png" alt="Clean" width={4096} height={4096} loading="lazy" className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          <h3 className="font-semibold text-base mb-1 text-black">Clean</h3>
                          <p className="text-xs text-gray-500 leading-relaxed">Remove dirt and debris from your shoes.</p>
                        </div>
                        <div className="how-step-card text-left flex-shrink-0 w-[84vw] max-w-[343px] sm:w-[343px] snap-center sm:snap-start select-none">
                          <div className="h-[260px] sm:h-[280px] bg-transparent rounded-2xl sm:rounded-3xl border border-gray-100 flex flex-col items-center justify-center mb-4 sm:mb-6 overflow-hidden relative group p-0">
                            <img src="/images/product-detail-images/how2.png" alt="Apply" width={4096} height={4096} loading="lazy" className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          <h3 className="font-semibold text-base mb-1 text-black">Apply</h3>
                          <p className="text-xs text-gray-500 leading-relaxed">Use the solution with gentle circular motions.</p>
                        </div>
                        <div className="how-step-card text-left flex-shrink-0 w-[84vw] max-w-[343px] sm:w-[343px] snap-center sm:snap-start select-none">
                          <div className="h-[260px] sm:h-[280px] bg-transparent rounded-2xl sm:rounded-3xl border border-gray-100 flex flex-col items-center justify-center mb-4 sm:mb-6 overflow-hidden relative group p-0">
                            <img src="/images/product-detail-images/how3.png" alt="Dry" width={4096} height={4096} loading="lazy" className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          <h3 className="font-semibold text-base mb-1 text-black">Dry</h3>
                          <p className="text-xs text-gray-500 leading-relaxed">Let your shoes air dry naturally.</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {/* Next button (visible on mobile and desktop) */}
                {(steps.length > 1 || useStatic) && (
                  <button
                    onClick={() => {
                      const stepW = typeof window !== 'undefined' && window.innerWidth < 640 ? window.innerWidth * 0.84 : 375
                      howScrollRef.current?.scrollBy({ left: stepW, behavior: 'smooth' })
                    }}
                    className="flex absolute right-1 sm:-right-5 top-[120px] sm:top-[140px] z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/95 border border-gray-200 shadow-md items-center justify-center hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
                    aria-label="Next step"
                  >
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </button>
                )}

                {/* Mobile Step Dots */}
                {(steps.length > 1 || useStatic) && (
                  <div className="flex items-center justify-center gap-1.5 mt-3 sm:hidden">
                    {Array.from({ length: !useStatic ? steps.length : 3 }).map((_, dotIdx) => (
                      <button
                        key={dotIdx}
                        onClick={() => {
                          if (!howScrollRef.current) return
                          const card = howScrollRef.current.querySelector('.how-step-card') as HTMLElement | null
                          const width = card ? card.offsetWidth + 16 : 320
                          howScrollRef.current.scrollTo({ left: dotIdx * width, behavior: 'smooth' })
                          setActiveHowStep(dotIdx)
                        }}
                        aria-label={`Go to step ${dotIdx + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          dotIdx === activeHowStep ? "w-5 bg-black" : "w-1.5 bg-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* BRAND PROMISE SPLIT */}
      <div className="flex flex-col md:flex-row w-full bg-white mb-20 min-h-[600px]">
        <div className="flex-1 bg-black relative overflow-hidden group min-h-[400px] md:min-h-full flex items-center justify-center">
          <iframe
            src="https://www.youtube-nocookie.com/embed/vGIpohuaV5k?autoplay=1&mute=1&loop=1&playlist=vGIpohuaV5k&playsinline=1&controls=0&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3"
            title="Meet the PRO Shoe Care Range | Care Is The New Flex"
            className="w-full h-full min-h-[450px] border-0 pointer-events-none scale-105"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        <div className="flex-1 bg-[#f0f0f5] flex items-center justify-center p-8 lg:p-12 relative overflow-hidden min-h-[300px] md:min-h-full">
          <div className="relative z-10 w-full max-w-lg">
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400 mb-2 uppercase">Got Questions?</p>
            <h2 className="text-xl font-black mb-6 uppercase text-black">Frequently Asked Questions</h2>
            <div className="space-y-2 text-left">
              {faqItems.map((item, i) => (
                <div key={i} className="border border-gray-300 rounded-xl overflow-hidden bg-white">
                  <button
                    className="w-full flex justify-between items-center px-5 py-4 font-bold text-xs uppercase tracking-widest text-black hover:bg-gray-50"
                    onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                  >
                    <span className="text-left">{item.q}</span>
                    <svg className={`w-4 h-4 flex-shrink-0 ml-2 transition-transform text-gray-400 ${faqOpen === i ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {faqOpen === i && (
                    <div className="px-5 pb-4 pt-2 border-t border-gray-100 text-sm text-gray-600 leading-relaxed normal-case tracking-normal font-normal">{item.a}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={s.inner as any}>
        {/* RELATED PRODUCTS / COMPLETE YOUR ROUTINE */}
        <div className="py-16 text-center">
          <h2 className="text-3xl font-semibold mb-2">Complete Your Routine</h2>
          <p className="text-gray-500 text-sm tracking-wide mb-12">Products that work perfectly together</p>
          <div data-testid="related-products-container">
            {relatedProducts}
          </div>
        </div>

      </div>
    </div>
  )
}

export default StagingProductTemplate
