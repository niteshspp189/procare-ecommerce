import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Switch,
  Table,
  Text,
  Textarea,
  toast,
} from "@medusajs/ui"
import { ArrowPath, ArrowUpRightOnBox, DocumentText } from "@medusajs/icons"
import { useEffect, useMemo, useState } from "react"

interface SitemapEntry {
  loc: string
  lastmod: string
  changefreq: string
  priority: string
  source: "static" | "product" | "category" | "collection" | "blog" | "custom"
}

interface SitemapStats {
  total: number
  static: number
  categories: number
  collections: number
  products: number
  blogs: number
  custom: number
}

// Note: Intentionally omits defineRouteConfig so this utility route is accessible
// directly at /store-backend/sitemap without cluttering the Admin sidebar menu.
const SitemapManagerPage = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [extraUrlsText, setExtraUrlsText] = useState("")
  const [excludedPathsText, setExcludedPathsText] = useState("")
  const [useCustomXml, setUseCustomXml] = useState(false)
  const [customXmlOverride, setCustomXmlOverride] = useState("")
  const [liveXml, setLiveXml] = useState("")
  const [urls, setUrls] = useState<SitemapEntry[]>([])
  const [stats, setStats] = useState<SitemapStats>({
    total: 0,
    static: 0,
    categories: 0,
    collections: 0,
    products: 0,
    blogs: 0,
    custom: 0,
  })
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const loadSitemap = async () => {
    setLoading(true)
    try {
      const res = await fetch("/admin/custom/sitemap", { credentials: "include" })
      const data = await res.json()
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to load sitemap data")
        return
      }
      setExtraUrlsText((data.config?.extra_urls || []).join("\n"))
      setExcludedPathsText((data.config?.excluded_paths || []).join("\n"))
      setUseCustomXml(Boolean(data.config?.use_custom_xml))
      setCustomXmlOverride(data.config?.custom_xml_override || data.generatedXml || "")
      setLiveXml(data.xml || "")
      setUrls(data.urls || [])
      if (data.stats) setStats(data.stats)
      setUpdatedAt(data.config?.updated_at || null)
    } catch (err: any) {
      toast.error(err.message || "Error loading sitemap")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSitemap()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const extra_urls = extraUrlsText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
      const excluded_paths = excludedPathsText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)

      const res = await fetch("/admin/custom/sitemap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          extra_urls,
          excluded_paths,
          use_custom_xml: useCustomXml,
          custom_xml_override: customXmlOverride,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to update sitemap")
        return
      }
      setLiveXml(data.xml || "")
      setUrls(data.urls || [])
      if (data.stats) setStats(data.stats)
      setUpdatedAt(data.config?.updated_at || new Date().toISOString())
      toast.success("Live sitemap.xml updated successfully!")
    } catch (err: any) {
      toast.error(err.message || "Failed to update sitemap")
    } finally {
      setSaving(false)
    }
  }

  const handleDownload = () => {
    const blob = new Blob([liveXml], { type: "application/xml" })
    const href = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = href
    a.download = "sitemap.xml"
    a.click()
    URL.revokeObjectURL(href)
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(liveXml)
    toast.success("Copied live XML to clipboard")
  }

  const filteredUrls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return urls
    return urls.filter((u) => u.loc.toLowerCase().includes(q) || u.source.includes(q))
  }, [urls, searchQuery])

  return (
    <div className="w-full flex flex-col gap-y-6">
      <Container className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Heading level="h1" className="text-lg font-semibold text-ui-fg-base flex items-center gap-2">
            <DocumentText />
            Live Sitemap.xml Manager
          </Heading>
          <Text className="text-ui-fg-subtle text-xs mt-1">
            Auto-syncs published products, categories, collections, blogs, and static pages to{" "}
            <span className="font-mono">https://www.propremiumcare.com/sitemap.xml</span>.
            {updatedAt ? ` Last saved: ${new Date(updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST.` : ""}
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://www.propremiumcare.com/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-ui-border-base hover:bg-ui-bg-subtle text-ui-fg-base"
          >
            View Live XML
            <ArrowUpRightOnBox />
          </a>
          <Button variant="secondary" size="small" onClick={loadSitemap} disabled={loading}>
            <ArrowPath />
            Refresh
          </Button>
          <Button variant="primary" size="small" onClick={handleSave} isLoading={saving} disabled={loading}>
            Save &amp; Update Sitemap
          </Button>
        </div>
      </Container>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {[
          { label: "Total URLs", val: stats.total },
          { label: "Products", val: stats.products },
          { label: "Categories", val: stats.categories },
          { label: "Collections", val: stats.collections },
          { label: "Static Pages", val: stats.static },
          { label: "Custom / Blogs", val: stats.custom + stats.blogs },
        ].map((item) => (
          <Container key={item.label} className="p-4">
            <Text className="text-xs text-ui-fg-muted">{item.label}</Text>
            <Heading level="h2" className="text-xl font-bold mt-1">
              {item.val}
            </Heading>
          </Container>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Container className="p-5 flex flex-col gap-3">
          <Heading level="h2" className="text-sm font-semibold">
            Extra URLs to Include (one path or full URL per line)
          </Heading>
          <Textarea
            rows={5}
            placeholder="/categories/creams-&-polish&#10;https://www.propremiumcare.com/our-story"
            value={extraUrlsText}
            onChange={(e) => setExtraUrlsText(e.target.value)}
          />
        </Container>

        <Container className="p-5 flex flex-col gap-3">
          <Heading level="h2" className="text-sm font-semibold">
            Excluded Paths (one path per line)
          </Heading>
          <Textarea
            rows={5}
            placeholder="/categories/table-of-contents&#10;/cart&#10;/account"
            value={excludedPathsText}
            onChange={(e) => setExcludedPathsText(e.target.value)}
          />
        </Container>
      </div>

      <Container className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Heading level="h2" className="text-sm font-semibold">
              Manual Raw XML Override (Optional)
            </Heading>
            <Text className="text-xs text-ui-fg-subtle">
              Leave OFF to keep sitemap.xml automatically synced with your live catalog. Turn ON only if you want to serve custom raw XML verbatim.
            </Text>
          </div>
          <Switch checked={useCustomXml} onCheckedChange={setUseCustomXml} />
        </div>
        {useCustomXml && (
          <Textarea
            rows={12}
            className="font-mono text-xs"
            value={customXmlOverride}
            onChange={(e) => setCustomXmlOverride(e.target.value)}
          />
        )}
      </Container>

      <Container className="p-5 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Heading level="h2" className="text-sm font-semibold">
            Active Sitemap URLs ({filteredUrls.length})
          </Heading>
          <div className="flex items-center gap-2">
            <Input
              size="small"
              placeholder="Filter URLs or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Button variant="secondary" size="small" onClick={handleCopy} disabled={!liveXml}>
              Copy XML
            </Button>
            <Button variant="secondary" size="small" onClick={handleDownload} disabled={!liveXml}>
              Download
            </Button>
          </div>
        </div>

        <div className="max-h-[420px] overflow-y-auto border border-ui-border-base rounded-md">
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>URL</Table.HeaderCell>
                <Table.HeaderCell>Type</Table.HeaderCell>
                <Table.HeaderCell>Priority</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {filteredUrls.map((entry) => (
                <Table.Row key={entry.loc}>
                  <Table.Cell className="font-mono text-xs">{entry.loc}</Table.Cell>
                  <Table.Cell>
                    <Badge size="2xsmall" color="grey">
                      {entry.source}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell className="text-xs">{entry.priority}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      </Container>
    </div>
  )
}

export default SitemapManagerPage
