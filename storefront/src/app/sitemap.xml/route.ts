import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const BACKEND_URL = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

const FALLBACK_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.propremiumcare.com/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://www.propremiumcare.com/shop</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>`

export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL.replace(/\/+$/, "")}/store/custom/sitemap`, {
      headers: {
        ...(PUBLISHABLE_KEY ? { "x-publishable-api-key": PUBLISHABLE_KEY } : {}),
      },
      cache: "no-store",
    })

    if (!res.ok) {
      throw new Error(`Backend sitemap endpoint returned ${res.status}`)
    }

    const data = await res.json()
    const xml = typeof data?.xml === "string" && data.xml.trim() ? data.xml : FALLBACK_XML

    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, must-revalidate",
      },
    })
  } catch (error) {
    console.error("[Storefront /sitemap.xml] Failed to fetch dynamic sitemap:", error)
    return new NextResponse(FALLBACK_XML, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    })
  }
}
