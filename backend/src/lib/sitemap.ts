export const SITEMAP_ORIGIN = "https://www.propremiumcare.com"

export interface SitemapConfig {
  extra_urls: string[]
  excluded_paths: string[]
  use_custom_xml: boolean
  custom_xml_override: string
  updated_at?: string
}

export interface SitemapEntry {
  loc: string
  lastmod: string
  changefreq: string
  priority: string
  source: "static" | "product" | "category" | "collection" | "blog" | "custom"
}

export const DEFAULT_EXCLUDED_PATHS = [
  "/categories/table-of-contents",
  "/cart",
  "/account",
  "/checkout",
]

const STATIC_PAGES: Array<{ path: string; priority: string; changefreq: string }> = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/shop", priority: "0.9", changefreq: "daily" },
  { path: "/categories/shoe-care", priority: "0.8", changefreq: "weekly" },
  { path: "/collections", priority: "0.7", changefreq: "weekly" },
  { path: "/blog", priority: "0.7", changefreq: "weekly" },
  { path: "/our-story", priority: "0.8", changefreq: "monthly" },
  { path: "/faq", priority: "0.8", changefreq: "monthly" },
  { path: "/contact", priority: "0.8", changefreq: "monthly" },
  { path: "/compliance-certifications", priority: "0.6", changefreq: "monthly" },
  { path: "/shipping-and-exchange", priority: "0.6", changefreq: "monthly" },
  { path: "/refund-policy", priority: "0.5", changefreq: "monthly" },
  { path: "/privacy-policy", priority: "0.5", changefreq: "monthly" },
  { path: "/terms-and-conditions", priority: "0.5", changefreq: "monthly" },
]

function normalizePath(input: string): string {
  const trimmed = String(input || "").trim()
  if (!trimmed) return ""
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed)
      return parsed.pathname === "/" ? "/" : parsed.pathname.replace(/\/+$/, "")
    }
  } catch {
    // ignore malformed URL and treat as path
  }
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`
  return withSlash === "/" ? "/" : withSlash.replace(/\/+$/, "")
}

function toFullUrl(input: string): string {
  const trimmed = String(input || "").trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed)
      const p = u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, "")
      return `${SITEMAP_ORIGIN}${p}${u.search}`
    } catch {
      return ""
    }
  }
  const path = normalizePath(trimmed)
  return path === "/" ? `${SITEMAP_ORIGIN}/` : `${SITEMAP_ORIGIN}${path}`
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function toIsoDate(value: any, fallbackIso: string): string {
  if (!value) return fallbackIso
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? fallbackIso : d.toISOString()
}

export function normalizeSitemapConfig(raw: any): SitemapConfig {
  const extra_urls = Array.isArray(raw?.extra_urls)
    ? raw.extra_urls.map((u: any) => String(u || "").trim()).filter(Boolean)
    : []
  const excluded_paths = Array.isArray(raw?.excluded_paths)
    ? raw.excluded_paths.map((p: any) => normalizePath(String(p || ""))).filter(Boolean)
    : [...DEFAULT_EXCLUDED_PATHS]
  return {
    extra_urls,
    excluded_paths: Array.from(new Set(excluded_paths)),
    use_custom_xml: Boolean(raw?.use_custom_xml),
    custom_xml_override: typeof raw?.custom_xml_override === "string" ? raw.custom_xml_override : "",
    updated_at: typeof raw?.updated_at === "string" ? raw.updated_at : undefined,
  }
}

export async function generateSitemapBundle(pgConnection: any) {
  const nowIso = new Date().toISOString()
  const store = await pgConnection("store").select("id", "metadata").first()
  const meta =
    store?.metadata && typeof store.metadata === "string"
      ? JSON.parse(store.metadata)
      : store?.metadata || {}

  const config = normalizeSitemapConfig(meta.sitemap_config)
  const excludedSet = new Set(config.excluded_paths.map(normalizePath))

  const entries: SitemapEntry[] = []
  const seenLocs = new Set<string>()

  const pushEntry = (entry: SitemapEntry) => {
    const pathOnly = normalizePath(entry.loc)
    if (!entry.loc || excludedSet.has(pathOnly) || seenLocs.has(entry.loc)) {
      return
    }
    seenLocs.add(entry.loc)
    entries.push(entry)
  }

  // 1. Static storefront pages
  for (const page of STATIC_PAGES) {
    const loc = page.path === "/" ? `${SITEMAP_ORIGIN}/` : `${SITEMAP_ORIGIN}${page.path}`
    pushEntry({
      loc,
      lastmod: nowIso,
      changefreq: page.changefreq,
      priority: page.priority,
      source: "static",
    })
  }

  // 2. Active categories (published/public)
  const categories = await pgConnection("product_category")
    .select("handle", "updated_at")
    .whereNull("deleted_at")
    .where("is_active", true)
    .where("is_internal", false)
    .orderBy("handle", "asc")

  for (const cat of categories) {
    if (!cat.handle) continue
    pushEntry({
      loc: `${SITEMAP_ORIGIN}/categories/${cat.handle}`,
      lastmod: toIsoDate(cat.updated_at, nowIso),
      changefreq: "weekly",
      priority: "0.8",
      source: "category",
    })
  }

  // 3. Collections
  const collections = await pgConnection("product_collection")
    .select("handle", "updated_at")
    .whereNull("deleted_at")
    .orderBy("handle", "asc")

  for (const col of collections) {
    if (!col.handle) continue
    pushEntry({
      loc: `${SITEMAP_ORIGIN}/collections/${col.handle}`,
      lastmod: toIsoDate(col.updated_at, nowIso),
      changefreq: "weekly",
      priority: "0.7",
      source: "collection",
    })
  }

  // 4. Published products
  const products = await pgConnection("product")
    .select("handle", "updated_at")
    .whereNull("deleted_at")
    .where("status", "published")
    .orderBy("created_at", "asc")

  for (const prod of products) {
    if (!prod.handle) continue
    pushEntry({
      loc: `${SITEMAP_ORIGIN}/products/${prod.handle}`,
      lastmod: toIsoDate(prod.updated_at, nowIso),
      changefreq: "weekly",
      priority: "0.8",
      source: "product",
    })
  }

  // 5. Published blog posts (if table exists)
  const hasBlogTable = await pgConnection.schema.hasTable("cms_blog_post")
  if (hasBlogTable) {
    const posts = await pgConnection("cms_blog_post")
      .select("slug", "updated_at", "published_at")
      .where("is_published", true)
      .orderBy("display_order", "asc")
    for (const post of posts) {
      if (!post.slug) continue
      pushEntry({
        loc: `${SITEMAP_ORIGIN}/blog/${post.slug}`,
        lastmod: toIsoDate(post.updated_at || post.published_at, nowIso),
        changefreq: "monthly",
        priority: "0.7",
        source: "blog",
      })
    }
  }

  // 6. Extra admin-configured URLs
  for (const rawUrl of config.extra_urls) {
    const full = toFullUrl(rawUrl)
    if (!full) continue
    pushEntry({
      loc: full,
      lastmod: nowIso,
      changefreq: "weekly",
      priority: "0.7",
      source: "custom",
    })
  }

  const generatedXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    ),
    "</urlset>",
    "",
  ].join("\n")

  const xml =
    config.use_custom_xml && config.custom_xml_override.trim().startsWith("<")
      ? config.custom_xml_override.trim()
      : generatedXml

  const stats = {
    total: entries.length,
    static: entries.filter((e) => e.source === "static").length,
    categories: entries.filter((e) => e.source === "category").length,
    collections: entries.filter((e) => e.source === "collection").length,
    products: entries.filter((e) => e.source === "product").length,
    blogs: entries.filter((e) => e.source === "blog").length,
    custom: entries.filter((e) => e.source === "custom").length,
  }

  return {
    config,
    urls: entries,
    xml,
    generatedXml,
    stats,
  }
}
