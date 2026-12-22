import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { generateSitemapBundle } from "../../../../lib/sitemap"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const pgConnection = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    const bundle = await generateSitemapBundle(pgConnection)
    return res.json({
      success: true,
      xml: bundle.xml,
      urls: bundle.urls,
      stats: bundle.stats,
      updated_at: bundle.config.updated_at || new Date().toISOString(),
    })
  } catch (error: any) {
    console.error("[Storefront Sitemap API] Error:", error)
    return res.status(500).json({ success: false, message: error.message || "Failed to generate sitemap" })
  }
}
