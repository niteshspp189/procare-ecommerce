import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { generateSitemapBundle, normalizeSitemapConfig } from "../../../../lib/sitemap"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const pgConnection = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    const bundle = await generateSitemapBundle(pgConnection)
    return res.json({
      success: true,
      ...bundle,
    })
  } catch (error: any) {
    console.error("[Admin Sitemap GET] Error:", error)
    return res.status(500).json({ success: false, message: error.message || "Failed to load sitemap" })
  }
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  try {
    const pgConnection = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    const store = await pgConnection("store").select("id", "metadata").first()
    if (!store) {
      return res.status(404).json({ success: false, message: "Store not found" })
    }

    const currentMeta =
      store.metadata && typeof store.metadata === "string"
        ? JSON.parse(store.metadata)
        : store.metadata || {}

    const nextConfig = normalizeSitemapConfig({
      ...(req.body as Record<string, any>),
      updated_at: new Date().toISOString(),
    })

    if (nextConfig.use_custom_xml) {
      const trimmed = nextConfig.custom_xml_override.trim()
      if (!trimmed.includes("<urlset") || !trimmed.includes("</urlset>")) {
        return res.status(400).json({
          success: false,
          message: "Custom XML override must contain valid <urlset>...</urlset> tags.",
        })
      }
    }

    await pgConnection("store")
      .where({ id: store.id })
      .update({
        metadata: JSON.stringify({
          ...currentMeta,
          sitemap_config: nextConfig,
        }),
        updated_at: new Date(),
      })

    const bundle = await generateSitemapBundle(pgConnection)
    return res.json({
      success: true,
      message: "Live sitemap updated successfully",
      ...bundle,
    })
  } catch (error: any) {
    console.error("[Admin Sitemap POST] Error:", error)
    return res.status(500).json({ success: false, message: error.message || "Failed to update sitemap" })
  }
}
