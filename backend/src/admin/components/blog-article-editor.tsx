import {
  Container,
  Heading,
  Text,
  Button,
  Badge,
  Input,
  Label,
  Textarea,
  toast,
} from "@medusajs/ui"
import {
  ArrowLeft,
  ArrowUpRightOnBox,
  Photo,
  Trash,
} from "@medusajs/icons"
import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"

const ALLOWED_EXTS = [".webp", ".png", ".jpg", ".jpeg"]
const ALLOWED_MIMES = ["image/webp", "image/png", "image/jpeg", "image/jpg"]
const MAX_FILE_SIZE_BYTES = 1 * 1024 * 1024 // 1.0 MB

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function formatInlineMarkdown(text: string): string {
  let out = escapeHtml(text)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>")
  return out
}

function isLikelyHtml(content: string): boolean {
  return /<(h[1-6]|p|ul|ol|li|blockquote|div|strong|em|br|hr|a|img|figure|figcaption)\b[^>]*>/i.test(content)
}

/**
 * Convert legacy Markdown articles into clean semantic HTML on load so the WYSIWYG editor
 * displays existing posts properly without exposing raw Markdown tokens.
 */
function markdownToRichHtml(raw: string): string {
  const trimmed = (raw || "").trim()
  if (!trimmed) return ""
  if (isLikelyHtml(trimmed)) return trimmed

  const blocks = trimmed.split(/\n{2,}/)
  return blocks
    .map((block) => {
      const b = block.trim()
      if (!b) return ""
      if (/^#([^#\n]+)#$/.test(b)) {
        return `<h2>${formatInlineMarkdown(b.slice(1, -1).trim())}</h2>`
      }
      if (b.startsWith("## ")) {
        return `<h2>${formatInlineMarkdown(b.slice(3).trim())}</h2>`
      }
      if (b.startsWith("### ")) {
        return `<h3>${formatInlineMarkdown(b.slice(4).trim())}</h3>`
      }
      if (b.startsWith("# ")) {
        return `<h2>${formatInlineMarkdown(b.slice(2).trim())}</h2>`
      }
      if (b.startsWith("> ")) {
        const quote = b
          .split("\n")
          .map((line) => line.replace(/^>\s?/, ""))
          .join("<br />")
        return `<blockquote>${formatInlineMarkdown(quote).replace(/&lt;br \/&gt;/g, "<br />")}</blockquote>`
      }
      if (b.startsWith("---")) {
        return "<hr />"
      }
      const lines = b.split("\n").map((l) => l.trim())
      if (lines.every((l) => l.startsWith("* ") || l.startsWith("- "))) {
        const items = lines.map((l) => `<li>${formatInlineMarkdown(l.replace(/^[\*\-]\s+/, ""))}</li>`).join("")
        return `<ul>${items}</ul>`
      }
      if (lines.every((l) => /^\d+\.\s/.test(l))) {
        const items = lines.map((l) => `<li>${formatInlineMarkdown(l.replace(/^\d+\.\s+/, ""))}</li>`).join("")
        return `<ol>${items}</ol>`
      }
      return `<p>${lines.map(formatInlineMarkdown).join("<br />")}</p>`
    })
    .filter(Boolean)
    .join("\n")
}

function stripHtmlToText(html: string): string {
  return (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function sanitizeSlug(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

interface BlogArticleEditorProps {
  postId?: string
}

export const BlogArticleEditor = ({ postId }: BlogArticleEditorProps) => {
  const navigate = useNavigate()
  const isEditMode = Boolean(postId)

  const [isLoading, setIsLoading] = useState(isEditMode)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isUploadingInlineImage, setIsUploadingInlineImage] = useState(false)
  const [showInlineImagePanel, setShowInlineImagePanel] = useState(false)
  const [inlineImageUrl, setInlineImageUrl] = useState("")
  const [inlineImageAlt, setInlineImageAlt] = useState("")
  const [hasSelectedImage, setHasSelectedImage] = useState(false)
  const [slugTouched, setSlugTouched] = useState(isEditMode)
  const [editorMode, setEditorMode] = useState<"visual" | "html">("visual")

  // Article Fields
  const [formTitle, setFormTitle] = useState("")
  const [formSlug, setFormSlug] = useState("")
  const [formCategory, setFormCategory] = useState("")
  const [formExcerpt, setFormExcerpt] = useState("")
  const [formFeaturedImage, setFormFeaturedImage] = useState("")
  const [formContent, setFormContent] = useState("")
  const [formAuthor, setFormAuthor] = useState("PRO Care Editorial")
  const [formReadTime, setFormReadTime] = useState("4 min read")
  const [formIsPublished, setFormIsPublished] = useState(true)
  const [formDisplayOrder, setFormDisplayOrder] = useState("0")

  // SEO Fields
  const [formSeoTitle, setFormSeoTitle] = useState("")
  const [formMetaDescription, setFormMetaDescription] = useState("")
  const [formSeoKeywords, setFormSeoKeywords] = useState("")

  const editorRef = useRef<HTMLDivElement>(null)
  const savedSelectionRef = useRef<Range | null>(null)
  const selectedImgRef = useRef<HTMLImageElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const inlineFileInputRef = useRef<HTMLInputElement>(null)

  const loadPost = useCallback(async () => {
    if (!postId) return
    setIsLoading(true)
    try {
      const res = await fetch(`/admin/custom/blogs/${encodeURIComponent(postId)}`, {
        credentials: "include",
      })
      const data = await res.json()
      if (!res.ok || !data.success || !data.post) {
        toast.error(data.message || "Article not found")
        navigate("/blogs")
        return
      }
      const post = data.post
      const htmlContent = markdownToRichHtml(post.content || "")
      setFormTitle(post.title || "")
      setFormSlug(post.slug || "")
      setFormCategory(post.category || "")
      setFormExcerpt(post.excerpt || "")
      setFormFeaturedImage(post.featured_image || "")
      setFormContent(htmlContent)
      setFormAuthor(post.author || "PRO Care Editorial")
      setFormReadTime(post.read_time || "4 min read")
      setFormIsPublished(Boolean(post.is_published))
      setFormDisplayOrder(String(post.display_order ?? 0))
      setFormSeoTitle(post.seo_title || "")
      setFormMetaDescription(post.meta_description || "")
      setFormSeoKeywords(post.seo_keywords || "")
      setSlugTouched(true)

      if (editorRef.current) {
        editorRef.current.innerHTML = htmlContent
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Failed to load article")
    } finally {
      setIsLoading(false)
    }
  }, [postId, navigate])

  useEffect(() => {
    loadPost()
  }, [loadPost])

  // Keep contentEditable DOM synced on initial data load or when switching back to Visual mode
  useEffect(() => {
    if (editorMode === "visual" && editorRef.current && editorRef.current.innerHTML !== formContent) {
      editorRef.current.innerHTML = formContent
    }
  }, [editorMode, isLoading])

  const cleanEditorHtml = (rawHtml: string): string => {
    return (rawHtml || "")
      .replace(/\s*data-selected-img="true"/g, "")
      .replace(/<figure>\s*<\/figure>/gi, "")
  }

  const syncFromEditorDom = () => {
    if (editorRef.current) {
      setFormContent(cleanEditorHtml(editorRef.current.innerHTML))
    }
  }

  const clearSelectedImage = () => {
    if (selectedImgRef.current) {
      selectedImgRef.current.removeAttribute("data-selected-img")
      selectedImgRef.current = null
    }
    setHasSelectedImage(false)
  }

  const selectEditorImage = (img: HTMLImageElement) => {
    clearSelectedImage()
    img.setAttribute("data-selected-img", "true")
    selectedImgRef.current = img
    setHasSelectedImage(true)

    if (editorRef.current) {
      editorRef.current.focus()
      const targetNode = img.closest("figure") || img
      const sel = window.getSelection()
      const range = document.createRange()
      range.selectNode(targetNode)
      sel?.removeAllRanges()
      sel?.addRange(range)
      savedSelectionRef.current = range.cloneRange()
    }
  }

  const removeSelectedImage = (): boolean => {
    const img = selectedImgRef.current
    if (!img || !editorRef.current?.contains(img)) {
      clearSelectedImage()
      return false
    }
    const target = img.closest("figure") || img
    const nextNode = target.nextSibling
    const parent = target.parentNode
    target.remove()
    selectedImgRef.current = null
    setHasSelectedImage(false)

    editorRef.current.focus()
    if (parent) {
      const sel = window.getSelection()
      const range = document.createRange()
      if (nextNode && parent.contains(nextNode)) {
        range.setStart(nextNode, 0)
        range.collapse(true)
      } else {
        range.selectNodeContents(editorRef.current)
        range.collapse(false)
      }
      sel?.removeAllRanges()
      sel?.addRange(range)
      savedSelectionRef.current = range.cloneRange()
    }
    syncFromEditorDom()
    return true
  }

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    if (target && target.tagName === "IMG") {
      e.preventDefault()
      selectEditorImage(target as HTMLImageElement)
      return
    }
    clearSelectedImage()
    saveEditorSelection()
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === "Backspace" || e.key === "Delete") && selectedImgRef.current) {
      e.preventDefault()
      removeSelectedImage()
      return
    }
    if (selectedImgRef.current && !e.metaKey && !e.ctrlKey && !e.altKey && e.key !== "Shift") {
      clearSelectedImage()
    }
  }

  const saveEditorSelection = () => {
    if (!editorRef.current) return
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0)
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        savedSelectionRef.current = range.cloneRange()
      }
    }
  }

  const execFormat = (command: string, value?: string) => {
    if (editorMode !== "visual") return
    editorRef.current?.focus()
    document.execCommand(command, false, value)
    syncFromEditorDom()
  }

  const handleInsertLink = () => {
    if (editorMode !== "visual") return
    const url = window.prompt("Enter link URL (e.g. https://propremiumcare.com/shop or /shop):", "https://")
    if (!url || !url.trim()) return
    const safeUrl = url.trim()
    if (!/^https?:\/\//i.test(safeUrl) && !safeUrl.startsWith("/")) {
      toast.error("Please enter a valid http(s):// URL or site-relative /path")
      return
    }
    execFormat("createLink", safeUrl)
  }

  const handleEditorPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const html = e.clipboardData.getData("text/html")
    const plain = e.clipboardData.getData("text/plain")
    if (!html && plain) return // default plain paste works cleanly
    if (html) {
      e.preventDefault()
      // Strip inline styles/classes/scripts from Google Docs / Word pastes while preserving clean tags
      const doc = new DOMParser().parseFromString(html, "text/html")
      doc.querySelectorAll("script, style, meta, link").forEach((el) => el.remove())
      doc.querySelectorAll("*").forEach((el) => {
        const allowed = el.tagName === "IMG" ? ["src", "alt"] : ["href", "target", "rel"]
        for (const attr of Array.from(el.attributes)) {
          if (!allowed.includes(attr.name) || /^\s*javascript:/i.test(attr.value)) {
            el.removeAttribute(attr.name)
          }
        }
      })
      document.execCommand("insertHTML", false, doc.body.innerHTML)
      syncFromEditorDom()
    }
  }

  const handleTitleChange = (val: string) => {
    setFormTitle(val)
    if (!isEditMode && !slugTouched) {
      setFormSlug(sanitizeSlug(val))
    }
  }

  const handleEstimateReadTime = () => {
    const plain = stripHtmlToText(editorMode === "visual" ? (editorRef.current?.innerHTML || formContent) : formContent)
    const words = plain ? plain.split(/\s+/).length : 0
    const mins = Math.max(1, Math.ceil(words / 200))
    setFormReadTime(`${mins} min read`)
    toast.success(`Estimated ${mins} min read (${words} words)`)
  }

  const uploadBlogImageFile = async (file: File, prefix: "blog" | "blog-inline"): Promise<string | null> => {
    const fileExt = ("." + (file.name.split(".").pop() || "")).toLowerCase()
    const mimeType = (file.type || "").toLowerCase()
    if (!ALLOWED_EXTS.includes(fileExt) && !ALLOWED_MIMES.includes(mimeType)) {
      toast.error(`Unsupported format (${fileExt || mimeType})! Only WebP (.webp), PNG (.png), and JPEG (.jpg, .jpeg) images are allowed.`)
      return null
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
      toast.error(`File size (${sizeMB} MB) exceeds the 1.0 MB limit. Please compress your image.`)
      return null
    }

    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = (ev) => resolve((ev.target?.result as string) || null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(file)
    })

    if (!dataUrl) {
      toast.error("Failed to read image file")
      return null
    }

    const res = await fetch("/admin/custom/banners/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: file.name, dataUrl, prefix }),
      credentials: "include",
    })
    const data = await res.json()
    if (res.ok && data.success && data.url) {
      return data.url
    }
    toast.error(data.message || `Upload failed with status ${res.status}`)
    return null
  }

  const insertImageIntoContent = (src: string, altText: string) => {
    const cleanSrc = src.trim()
    if (!cleanSrc || /^\s*javascript:/i.test(cleanSrc)) {
      toast.error("Please provide a valid image URL")
      return
    }
    const cleanAlt = escapeHtml((altText || formTitle || "Article image").trim())
    const imgHtml = `<figure><img src="${escapeHtml(cleanSrc)}" alt="${cleanAlt}" /></figure><p><br /></p>`

    if (editorMode === "visual" && editorRef.current) {
      editorRef.current.focus()
      const sel = window.getSelection()
      if (savedSelectionRef.current && editorRef.current.contains(savedSelectionRef.current.commonAncestorContainer)) {
        sel?.removeAllRanges()
        sel?.addRange(savedSelectionRef.current)
        document.execCommand("insertHTML", false, imgHtml)
      } else {
        editorRef.current.insertAdjacentHTML("beforeend", imgHtml)
      }
      syncFromEditorDom()
      saveEditorSelection()
    } else {
      setFormContent((prev) => `${prev ? `${prev}\n` : ""}${imgHtml}`)
    }

    setInlineImageUrl("")
    setInlineImageAlt("")
    setShowInlineImagePanel(false)
    toast.success("Image inserted into article content!")
  }

  const handleFeaturedImageUpload = async (file: File) => {
    setIsUploadingImage(true)
    try {
      const url = await uploadBlogImageFile(file, "blog")
      if (url) {
        setFormFeaturedImage(url)
        toast.success("Featured image uploaded successfully!")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Network error uploading featured image")
    } finally {
      setIsUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleInlineImageUpload = async (file: File) => {
    setIsUploadingInlineImage(true)
    try {
      const url = await uploadBlogImageFile(file, "blog-inline")
      if (url) {
        insertImageIntoContent(url, inlineImageAlt)
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Network error uploading content image")
    } finally {
      setIsUploadingInlineImage(false)
      if (inlineFileInputRef.current) inlineFileInputRef.current.value = ""
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const latestContent = cleanEditorHtml(
      editorMode === "visual" && editorRef.current ? editorRef.current.innerHTML : formContent
    )

    if (!formTitle.trim()) {
      toast.error("Article Title is required")
      return
    }
    if (!stripHtmlToText(latestContent) && !/<img\b/i.test(latestContent)) {
      toast.error("Article Content cannot be empty")
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        title: formTitle.trim(),
        slug: formSlug.trim() || undefined,
        category: formCategory.trim() || null,
        excerpt: formExcerpt.trim() || null,
        featured_image: formFeaturedImage.trim() || null,
        content: latestContent.trim(),
        author: formAuthor.trim() || "PRO Care Editorial",
        read_time: formReadTime.trim() || "4 min read",
        seo_title: formSeoTitle.trim() || null,
        meta_description: formMetaDescription.trim() || null,
        seo_keywords: formSeoKeywords.trim() || null,
        is_published: formIsPublished,
        display_order: Number(formDisplayOrder) || 0,
      }

      const url = isEditMode ? `/admin/custom/blogs/${encodeURIComponent(postId!)}` : "/admin/custom/blogs"
      const res = await fetch(url, {
        method: isEditMode ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      })
      const data = await res.json()

      if (res.ok && data.success) {
        toast.success(isEditMode ? "Article updated successfully" : "Article created successfully")
        if (!isEditMode && data.post?.id) {
          navigate(`/blogs/${data.post.id}`)
        } else {
          setFormContent(latestContent.trim())
        }
      } else {
        toast.error(data.message || "Failed to save article")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Network error saving article")
    } finally {
      setIsSaving(false)
    }
  }

  const plainWordCount = (() => {
    const plain = stripHtmlToText(formContent)
    return plain ? plain.split(/\s+/).length : 0
  })()

  const previewSeoTitle = formSeoTitle.trim() || (formTitle.trim() ? `${formTitle.trim()} | PRO Care Guide` : "Article Title | PRO Care Guide")
  const previewMetaDesc =
    formMetaDescription.trim() ||
    formExcerpt.trim() ||
    "Add a Meta Description to control how this article appears in Google search results."
  const keywordPills = formSeoKeywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean)

  if (isLoading) {
    return (
      <Container className="p-12 text-center">
        <Text className="text-sm text-ui-fg-muted">Loading article editor...</Text>
      </Container>
    )
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-y-6 pb-16">
      {/* Top Bar */}
      <Container className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={() => navigate("/blogs")}
              className="flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Articles
            </Button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Heading level="h1" className="text-lg sm:text-xl font-bold">
                  {isEditMode ? "Edit Article" : "Write New Article"}
                </Heading>
                <Badge size="small" color={formIsPublished ? "green" : "orange"}>
                  {formIsPublished ? "Published" : "Draft"}
                </Badge>
              </div>
              <Text className="text-xs text-ui-fg-muted mt-0.5">
                {formSlug ? `/blog/${formSlug}` : "URL slug will be generated from the article title"}
              </Text>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isEditMode && formSlug && (
              <a
                href={`https://propremiumcare.com/blog/${formSlug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <ArrowUpRightOnBox className="w-3.5 h-3.5" />
                View Live
              </a>
            )}
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={() => navigate("/blogs")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="small"
              isLoading={isSaving}
              className="bg-black hover:bg-gray-800 text-white"
            >
              {isEditMode ? "Save Changes" : formIsPublished ? "Publish Article" : "Save Draft"}
            </Button>
          </div>
        </div>
      </Container>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Title, Rich Editor, SEO */}
        <div className="lg:col-span-2 flex flex-col gap-y-6">
          {/* Core Details */}
          <Container className="p-6 space-y-4">
            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Article Title *
              </Label>
              <Input
                placeholder="e.g. How to Clean White Sneakers Without Yellowing"
                value={formTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                URL Slug
              </Label>
              <div className="flex items-center rounded-md border border-ui-border-base bg-ui-bg-field overflow-hidden">
                <span className="px-3 py-1.5 text-xs font-mono text-gray-500 bg-gray-50 border-r border-ui-border-base select-none">
                  /blog/
                </span>
                <input
                  type="text"
                  placeholder="how-to-clean-white-sneakers"
                  value={formSlug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    setFormSlug(e.target.value)
                  }}
                  className="flex-1 px-3 py-1.5 text-xs font-mono bg-transparent outline-none text-gray-900"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  Short Excerpt (Card Summary)
                </Label>
                <span className="text-[11px] text-gray-400">
                  {formExcerpt.length} chars
                </span>
              </div>
              <Textarea
                placeholder="A concise 1-2 sentence summary shown on blog cards and used as fallback meta description..."
                value={formExcerpt}
                onChange={(e) => setFormExcerpt(e.target.value)}
                rows={3}
              />
            </div>
          </Container>

          {/* Rich Text Editor for Article Description / Content */}
          <Container className="p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <Heading level="h2" className="text-sm font-bold text-gray-900">
                  Article Content (Rich Text Editor) *
                </Heading>
                <Text className="text-xs text-gray-500">
                  Format headings, bold keywords, bullet lists, quotes, and product links directly.
                </Text>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-gray-500 font-medium">
                  {plainWordCount} words
                </span>
                <div className="inline-flex rounded-md border border-gray-200 bg-gray-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setEditorMode("visual")}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-all ${
                      editorMode === "visual"
                        ? "bg-white text-gray-900 shadow-2xs font-semibold"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("html")}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-all ${
                      editorMode === "html"
                        ? "bg-white text-gray-900 shadow-2xs font-semibold"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    HTML Source
                  </button>
                </div>
              </div>
            </div>

            <input
              ref={inlineFileInputRef}
              type="file"
              accept=".webp,.png,.jpg,.jpeg,image/webp,image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleInlineImageUpload(file)
              }}
            />

            {editorMode === "visual" ? (
              <div className="border border-gray-300 rounded-lg overflow-hidden bg-white shadow-2xs">
                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border-b border-gray-200">
                  <ToolbarButton label="H2" title="Heading 2" onAction={() => execFormat("formatBlock", "<h2>")} />
                  <ToolbarButton label="H3" title="Heading 3" onAction={() => execFormat("formatBlock", "<h3>")} />
                  <ToolbarButton label="P" title="Normal Paragraph" onAction={() => execFormat("formatBlock", "<p>")} />
                  <span className="w-px h-5 bg-gray-300 mx-1" />
                  <ToolbarButton label="B" title="Bold" className="font-bold" onAction={() => execFormat("bold")} />
                  <ToolbarButton label="I" title="Italic" className="italic" onAction={() => execFormat("italic")} />
                  <ToolbarButton label="U" title="Underline" className="underline" onAction={() => execFormat("underline")} />
                  <span className="w-px h-5 bg-gray-300 mx-1" />
                  <ToolbarButton label="• List" title="Bullet List" onAction={() => execFormat("insertUnorderedList")} />
                  <ToolbarButton label="1. List" title="Numbered List" onAction={() => execFormat("insertOrderedList")} />
                  <ToolbarButton label="Quote" title="Blockquote" onAction={() => execFormat("formatBlock", "<blockquote>")} />
                  <ToolbarButton label="Divider" title="Horizontal Rule" onAction={() => execFormat("insertHorizontalRule")} />
                  <span className="w-px h-5 bg-gray-300 mx-1" />
                  <ToolbarButton label="Link" title="Insert Link" onAction={handleInsertLink} />
                  <ToolbarButton
                    label="Image"
                    title="Insert Image into Content"
                    className={showInlineImagePanel ? "bg-white border-gray-300 font-semibold text-gray-900" : ""}
                    onAction={() => {
                      saveEditorSelection()
                      setShowInlineImagePanel((prev) => !prev)
                    }}
                  />
                  {hasSelectedImage && (
                    <ToolbarButton
                      label="Remove Image"
                      title="Delete selected image (or press Backspace/Delete)"
                      className="bg-red-50 border-red-200 text-red-700 hover:bg-red-100 hover:border-red-300 font-semibold"
                      onAction={() => removeSelectedImage()}
                    />
                  )}
                  <ToolbarButton label="Clear" title="Clear Formatting" onAction={() => execFormat("removeFormat")} />
                  <span className="w-px h-5 bg-gray-300 mx-1" />
                  <ToolbarButton label="Undo" title="Undo" onAction={() => execFormat("undo")} />
                  <ToolbarButton label="Redo" title="Redo" onAction={() => execFormat("redo")} />
                </div>

                {/* Inline Image Insertion Bar */}
                {showInlineImagePanel && (
                  <div className="p-3 bg-gray-50/90 border-b border-gray-200 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <Text className="text-xs font-semibold text-gray-800">
                        Insert Image at Cursor (Upload WebP/PNG/JPG ≤ 1.0 MB or Paste URL)
                      </Text>
                      <button
                        type="button"
                        onClick={() => setShowInlineImagePanel(false)}
                        className="text-xs text-gray-500 hover:text-gray-800 cursor-pointer self-end sm:self-auto"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-5">
                        <Input
                          placeholder="Image URL (e.g. /static/... or https://...)"
                          value={inlineImageUrl}
                          onChange={(e) => setInlineImageUrl(e.target.value)}
                          className="text-xs font-mono"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          placeholder="Alt text (SEO)"
                          value={inlineImageAlt}
                          onChange={(e) => setInlineImageAlt(e.target.value)}
                          className="text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="small"
                          isLoading={isUploadingInlineImage}
                          onClick={() => inlineFileInputRef.current?.click()}
                          className="flex items-center gap-1 whitespace-nowrap"
                        >
                          <Photo className="w-3.5 h-3.5" />
                          Upload
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="small"
                          disabled={!inlineImageUrl.trim()}
                          onClick={() => insertImageIntoContent(inlineImageUrl, inlineImageAlt)}
                          className="bg-black text-white hover:bg-gray-800 whitespace-nowrap"
                        >
                          Insert URL
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Editable Canvas */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onClick={handleEditorClick}
                  onKeyDown={handleEditorKeyDown}
                  onInput={() => {
                    syncFromEditorDom()
                    saveEditorSelection()
                  }}
                  onMouseUp={saveEditorSelection}
                  onKeyUp={saveEditorSelection}
                  onBlur={() => {
                    saveEditorSelection()
                    syncFromEditorDom()
                  }}
                  onPaste={handleEditorPaste}
                  data-placeholder="Start writing your article here..."
                  className="min-h-[420px] max-h-[680px] overflow-y-auto p-5 text-sm text-gray-800 leading-relaxed outline-none focus:bg-white [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-gray-900 [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-gray-900 [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:my-2.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2.5 [&_li]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-teal-500 [&_blockquote]:bg-teal-50/60 [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:my-3 [&_blockquote]:rounded-r [&_blockquote]:italic [&_a]:text-teal-700 [&_a]:underline [&_hr]:my-5 [&_hr]:border-gray-200 [&_figure]:my-4 [&_img]:max-w-full [&_img]:h-auto [&_img]:max-h-[420px] [&_img]:rounded-xl [&_img]:mx-auto [&_img]:block [&_img]:border [&_img]:border-gray-200 [&_img]:cursor-pointer [&_img[data-selected-img='true']]:ring-4 [&_img[data-selected-img='true']]:ring-blue-500 [&_img[data-selected-img='true']]:ring-offset-2"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    isLoading={isUploadingInlineImage}
                    onClick={() => inlineFileInputRef.current?.click()}
                    className="flex items-center gap-1.5"
                  >
                    <Photo className="w-3.5 h-3.5" />
                    Upload & Insert &lt;img&gt;
                  </Button>
                </div>
                <Textarea
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  rows={18}
                  placeholder="<h2>Heading</h2><p>Write or paste HTML here...</p>"
                  className="font-mono text-xs leading-relaxed"
                />
              </div>
            )}
          </Container>

          {/* SEO Settings Card */}
          <Container className="p-6 space-y-5">
            <div>
              <Heading level="h2" className="text-sm font-bold text-gray-900">
                SEO & Search Engine Metadata
              </Heading>
              <Text className="text-xs text-gray-500">
                Customize how search engines index and display this blog post.
              </Text>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  SEO Title (Meta Title)
                </Label>
                <span
                  className={`text-[11px] font-medium ${
                    formSeoTitle.length > 65 ? "text-amber-600" : "text-gray-400"
                  }`}
                >
                  {formSeoTitle.length} / 60 recommended
                </span>
              </div>
              <Input
                placeholder="e.g. Best Sneaker Wipes for White Shoes in India | PRO Care"
                value={formSeoTitle}
                onChange={(e) => setFormSeoTitle(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  Meta Description
                </Label>
                <span
                  className={`text-[11px] font-medium ${
                    formMetaDescription.length > 165 ? "text-amber-600" : "text-gray-400"
                  }`}
                >
                  {formMetaDescription.length} / 160 recommended
                </span>
              </div>
              <Textarea
                placeholder="Compelling 140-160 character summary for Google search snippets..."
                value={formMetaDescription}
                onChange={(e) => setFormMetaDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                SEO Keywords (Comma-separated)
              </Label>
              <Input
                placeholder="e.g. sneaker wipes, sneaker cleaning kit, white shoe cleaner, shoe care India"
                value={formSeoKeywords}
                onChange={(e) => setFormSeoKeywords(e.target.value)}
              />
              {keywordPills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {keywordPills.map((kw, idx) => (
                    <Badge key={`${kw}-${idx}`} size="small" color="grey">
                      {kw}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Live Search Preview */}
            <div className="p-4 rounded-lg border border-gray-200 bg-gray-50/70 space-y-1">
              <Text className="text-[11px] uppercase tracking-wider font-semibold text-gray-400 mb-2">
                Google Search Snippet Preview
              </Text>
              <p className="text-xs text-emerald-700 truncate font-mono">
                https://propremiumcare.com/blog/{formSlug || "article-slug"}
              </p>
              <p className="text-base font-medium text-blue-700 leading-snug line-clamp-1">
                {previewSeoTitle}
              </p>
              <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                {previewMetaDesc}
              </p>
            </div>
          </Container>
        </div>

        {/* Right Sidebar: Publishing & Featured Image Upload */}
        <div className="flex flex-col gap-y-6">
          {/* Publishing Settings */}
          <Container className="p-6 space-y-4">
            <Heading level="h2" className="text-sm font-bold text-gray-900">
              Publishing & Organization
            </Heading>

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Visibility
              </Label>
              <select
                value={formIsPublished ? "published" : "draft"}
                onChange={(e) => setFormIsPublished(e.target.value === "published")}
                className="w-full h-9 px-2.5 text-xs bg-white text-gray-800 rounded-md border border-gray-300"
              >
                <option value="published">Published (Visible on Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  Category <span className="font-normal text-gray-400">(Optional)</span>
                </Label>
                {formCategory && (
                  <button
                    type="button"
                    onClick={() => setFormCategory("")}
                    className="text-[11px] text-red-500 hover:text-red-700 font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <Input
                placeholder="e.g. Sneaker Care, Leather Care"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Author
              </Label>
              <Input
                value={formAuthor}
                onChange={(e) => setFormAuthor(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold text-gray-700">Read Time</Label>
                <button
                  type="button"
                  onClick={handleEstimateReadTime}
                  className="text-[11px] text-teal-700 hover:underline font-medium cursor-pointer"
                >
                  Auto-estimate
                </button>
              </div>
              <Input
                value={formReadTime}
                onChange={(e) => setFormReadTime(e.target.value)}
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Display Order
              </Label>
              <Input
                type="number"
                value={formDisplayOrder}
                onChange={(e) => setFormDisplayOrder(e.target.value)}
              />
            </div>
          </Container>

          {/* Featured Image Upload & URL */}
          <Container className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Heading level="h2" className="text-sm font-bold text-gray-900">
                Featured Image
              </Heading>
              <span className="text-[11px] text-gray-400">Max 1.0 MB</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".webp,.png,.jpg,.jpeg,image/webp,image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFeaturedImageUpload(file)
              }}
            />

            {formFeaturedImage ? (
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  <img
                    src={formFeaturedImage}
                    alt={formTitle || "Featured image preview"}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    isLoading={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5"
                  >
                    <Photo className="w-3.5 h-3.5" />
                    Replace Image
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="small"
                    onClick={() => setFormFeaturedImage("")}
                    title="Remove featured image"
                  >
                    <Trash className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isUploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[16/10] rounded-lg border-2 border-dashed border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100/70 transition-colors flex flex-col items-center justify-center gap-2 p-4 cursor-pointer text-center"
              >
                <Photo className="w-7 h-7 text-gray-400" />
                <div>
                  <Text className="text-xs font-semibold text-gray-700">
                    {isUploadingImage ? "Uploading image..." : "Click to Upload Featured Image"}
                  </Text>
                  <Text className="text-[11px] text-gray-400 mt-0.5">
                    WebP, PNG, or JPG/JPEG (max 1.0 MB)
                  </Text>
                </div>
              </button>
            )}

            <div>
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">
                Or Paste Featured Image URL
              </Label>
              <Input
                placeholder="/images/landing-page-images/cat-shoecare-new.webp"
                value={formFeaturedImage}
                onChange={(e) => setFormFeaturedImage(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </Container>
        </div>
      </div>
    </form>
  )
}

interface ToolbarButtonProps {
  label: string
  title: string
  className?: string
  onAction: () => void
}

const ToolbarButton = ({ label, title, className = "", onAction }: ToolbarButtonProps) => (
  <button
    type="button"
    title={title}
    onMouseDown={(e) => {
      e.preventDefault()
      onAction()
    }}
    className={`px-2 py-1 text-xs rounded border border-transparent hover:border-gray-300 hover:bg-white text-gray-700 cursor-pointer transition-colors ${className}`}
  >
    {label}
  </button>
)
