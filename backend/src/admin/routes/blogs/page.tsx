import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Container,
  Heading,
  Text,
  Button,
  Table,
  Badge,
  toast,
} from "@medusajs/ui"
import {
  BookOpen,
  ArrowPath,
  PencilSquare,
  Trash,
  Plus,
  ArrowUpRightOnBox,
} from "@medusajs/icons"
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"

interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt?: string | null
  content: string
  category: string
  featured_image?: string | null
  author: string
  read_time: string
  seo_title?: string | null
  meta_description?: string | null
  seo_keywords?: string | null
  is_published: boolean
  display_order: number
  published_at?: string
  created_at?: string
  updated_at?: string
}

const BlogsCMSPage = () => {
  const navigate = useNavigate()
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>("all")

  const fetchPosts = async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/admin/custom/blogs", { credentials: "include" })
      const data = await res.json()
      if (data.success) {
        setPosts(data.posts || [])
      } else {
        toast.error(data.message || "Failed to load blog posts")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Network error loading blog posts")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return
    try {
      const res = await fetch(`/admin/custom/blogs/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      })
      const data = await res.json()
      if (data.success) {
        toast.success("Blog post deleted")
        await fetchPosts()
      } else {
        toast.error(data.message || "Failed to delete blog post")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Network error deleting post")
    }
  }

  const uniqueCategories = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))
  const filteredPosts = posts.filter(
    (p) => activeCategoryTab === "all" || p.category === activeCategoryTab
  )

  return (
    <div className="flex flex-col gap-y-6 pb-12">
      {/* Header Container */}
      <Container className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <BookOpen className="w-6 h-6 text-ui-fg-base" />
              <Heading level="h1" className="text-xl font-bold">
                Blog & Editorial Guides
              </Heading>
            </div>
            <Text className="text-ui-fg-muted text-sm">
              Manage educational shoe care guides, featured images, rich article content, and SEO metadata for `/blog`.
            </Text>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              onClick={fetchPosts}
              className="flex items-center gap-1.5"
            >
              <ArrowPath className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="primary"
              size="small"
              onClick={() => navigate("/blogs/new")}
              className="flex items-center gap-1.5 bg-black hover:bg-gray-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Write New Article
            </Button>
          </div>
        </div>
      </Container>

      {/* Posts Table */}
      <Container className="p-0 overflow-hidden">
        <div className="p-4 border-b border-ui-border-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <Heading level="h2" className="text-base font-semibold">
            All Articles ({filteredPosts.length})
          </Heading>

          {uniqueCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveCategoryTab("all")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                  activeCategoryTab === "all"
                    ? "bg-white text-gray-900 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                All ({posts.length})
              </button>
              {uniqueCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategoryTab(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
                    activeCategoryTab === cat
                      ? "bg-white text-gray-900 shadow-2xs font-semibold"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {cat} ({posts.filter((p) => p.category === cat).length})
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Article</Table.HeaderCell>
                <Table.HeaderCell>Category</Table.HeaderCell>
                <Table.HeaderCell>SEO</Table.HeaderCell>
                <Table.HeaderCell>Author & Time</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell className="text-right">Action</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {isLoading ? (
                <Table.Row>
                  <Table.Cell className="text-center py-12 text-ui-fg-muted">
                    Loading articles...
                  </Table.Cell>
                </Table.Row>
              ) : filteredPosts.length === 0 ? (
                <Table.Row>
                  <Table.Cell className="text-center py-12 text-ui-fg-muted">
                    No articles found in this category.
                  </Table.Cell>
                </Table.Row>
              ) : (
                filteredPosts.map((post) => {
                  const hasSeo = Boolean(post.seo_title || post.meta_description || post.seo_keywords)
                  return (
                    <Table.Row key={post.id}>
                      <Table.Cell>
                        <div className="flex items-center gap-3">
                          {post.featured_image ? (
                            <img
                              src={post.featured_image}
                              alt={post.title}
                              className="w-14 h-10 object-cover rounded border border-gray-200 bg-gray-50 shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-10 rounded border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-gray-400 text-xs shrink-0">
                              No Img
                            </div>
                          )}
                          <div>
                            <button
                              type="button"
                              onClick={() => navigate(`/blogs/${post.id}`)}
                              className="font-semibold text-sm text-ui-fg-base hover:underline text-left cursor-pointer"
                            >
                              {post.title}
                            </button>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[11px] font-mono text-ui-fg-muted truncate max-w-[260px]">
                                /blog/{post.slug}
                              </span>
                              <a
                                href={`https://propremiumcare.com/blog/${post.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-gray-400 hover:text-gray-700"
                              >
                                <ArrowUpRightOnBox className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </Table.Cell>

                      <Table.Cell>
                        {post.category ? (
                          <Badge size="small" color="grey" className="font-medium text-xs">
                            {post.category}
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400 italic">None</span>
                        )}
                      </Table.Cell>

                      <Table.Cell>
                        {hasSeo ? (
                          <Badge size="small" color="blue">
                            Custom SEO
                          </Badge>
                        ) : (
                          <Badge size="small" color="grey">
                            Fallback
                          </Badge>
                        )}
                      </Table.Cell>

                      <Table.Cell>
                        <Text className="text-xs text-ui-fg-base font-medium">{post.author}</Text>
                        <Text className="text-[11px] text-ui-fg-muted">{post.read_time}</Text>
                      </Table.Cell>

                      <Table.Cell>
                        {post.is_published ? (
                          <Badge size="small" color="green">
                            Published
                          </Badge>
                        ) : (
                          <Badge size="small" color="orange">
                            Draft
                          </Badge>
                        )}
                      </Table.Cell>

                      <Table.Cell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="small"
                            onClick={() => navigate(`/blogs/${post.id}`)}
                            className="inline-flex items-center gap-1 font-medium bg-white hover:bg-gray-50 border border-gray-200 text-gray-800"
                          >
                            <PencilSquare className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="small"
                            onClick={() => handleDelete(post.id, post.title)}
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  )
                })
              )}
            </Table.Body>
          </Table>
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Blog CMS",
  icon: BookOpen,
})

export default BlogsCMSPage
