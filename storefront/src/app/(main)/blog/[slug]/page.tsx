import React from "react"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { getBlogPostBySlug } from "@lib/data/blogs"

interface BlogPostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const { post } = await getBlogPostBySlug(slug)

  if (!post) {
    return {
      title: "Article Not Found | PRO Care",
    }
  }

  const metaTitle = post.seo_title?.trim() || `${post.title} | PRO Care Guide`
  const metaDescription =
    post.meta_description?.trim() ||
    post.excerpt ||
    `Read ${post.title} on the official PRO Care shoe care journal.`
  const keywords = post.seo_keywords
    ? post.seo_keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined

  return {
    title: metaTitle,
    description: metaDescription,
    keywords,
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      images: post.featured_image ? [{ url: post.featured_image }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: post.featured_image ? [post.featured_image] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const { post, relatedPosts } = await getBlogPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const sanitizeHtml = (rawHtml: string): string => {
    return rawHtml
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
      .replace(/<(iframe|object|embed)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
      .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
  }

  const renderInlineMarkdown = (text: string): React.ReactNode => {
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    return <span dangerouslySetInnerHTML={{ __html: escaped }} />
  }

  // Supports both Rich Text Editor HTML and legacy Markdown articles
  const renderContent = (content: string) => {
    const isHtml = /<(h[1-6]|p|ul|ol|li|blockquote|div|strong|em|br|hr|a|img|figure|figcaption)\b[^>]*>/i.test(content)
    if (isHtml) {
      return (
        <div
          className="blog-rich-content text-gray-700 leading-relaxed [&_h2]:text-2xl [&_h2]:sm:text-3xl [&_h2]:font-extrabold [&_h2]:text-gray-900 [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:tracking-tight [&_h3]:text-xl [&_h3]:sm:text-2xl [&_h3]:font-bold [&_h3]:text-gray-900 [&_h3]:mt-8 [&_h3]:mb-3 [&_p]:text-base [&_p]:sm:text-lg [&_p]:leading-relaxed [&_p]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:my-4 [&_li]:pl-1 [&_blockquote]:border-l-4 [&_blockquote]:border-[#00b5a4] [&_blockquote]:bg-[#00b5a4]/5 [&_blockquote]:p-4 [&_blockquote]:my-6 [&_blockquote]:rounded-r-lg [&_blockquote]:text-gray-800 [&_blockquote]:italic [&_blockquote]:font-medium [&_a]:text-[#00b5a4] [&_a]:underline [&_a]:font-medium [&_strong]:font-bold [&_strong]:text-gray-900 [&_hr]:my-8 [&_hr]:border-gray-200 [&_figure]:my-8 [&_img]:max-w-full [&_img]:w-auto [&_img]:max-h-[580px] [&_img]:h-auto [&_img]:rounded-2xl [&_img]:mx-auto [&_img]:my-6 [&_img]:block [&_img]:shadow-sm [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:text-gray-500 [&_figcaption]:mt-2"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
        />
      )
    }

    const blocks = content.split("\n\n")

    return blocks.map((block, idx) => {
      const trimmed = block.trim()

      if (/^#([^#\n]+)#$/.test(trimmed)) {
        return (
          <h2 key={idx} className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-10 mb-4 tracking-tight">
            {trimmed.slice(1, -1).trim()}
          </h2>
        )
      }

      if (trimmed.startsWith("## ")) {
        return (
          <h2 key={idx} className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-10 mb-4 tracking-tight">
            {renderInlineMarkdown(trimmed.replace("## ", ""))}
          </h2>
        )
      }

      if (trimmed.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-xl sm:text-2xl font-bold text-gray-900 mt-8 mb-3">
            {renderInlineMarkdown(trimmed.replace("### ", ""))}
          </h3>
        )
      }

      if (trimmed.startsWith("> ")) {
        return (
          <blockquote key={idx} className="border-l-4 border-[#00b5a4] bg-[#00b5a4]/5 p-4 my-6 rounded-r-lg text-gray-800 italic font-medium">
            {renderInlineMarkdown(trimmed.replace(/^>\s?/, ""))}
          </blockquote>
        )
      }

      if (trimmed.startsWith("---")) {
        return <hr key={idx} className="my-8 border-gray-200" />
      }

      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        const items = trimmed.split("\n")
        return (
          <ul key={idx} className="list-disc list-inside space-y-2 my-4 text-gray-700 leading-relaxed pl-2">
            {items.map((it, i) => (
              <li key={i} className="pl-1">
                {renderInlineMarkdown(it.replace(/^[\*\-]\s+/, ""))}
              </li>
            ))}
          </ul>
        )
      }

      if (/^\d+\.\s/.test(trimmed)) {
        const items = trimmed.split("\n")
        return (
          <ol key={idx} className="list-decimal list-inside space-y-2 my-4 text-gray-700 leading-relaxed pl-2">
            {items.map((it, i) => (
              <li key={i} className="pl-1 font-medium text-gray-800">
                <span className="font-normal text-gray-700">{renderInlineMarkdown(it.replace(/^\d+\.\s+/, ""))}</span>
              </li>
            ))}
          </ol>
        )
      }

      return (
        <p key={idx} className="text-base sm:text-lg text-gray-700 leading-relaxed my-4">
          {renderInlineMarkdown(trimmed)}
        </p>
      )
    })
  }

  return (
    <article className="w-full bg-white min-h-screen py-10 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-8 font-medium">
          <LocalizedClientLink href="/" className="hover:text-black transition-colors">
            Home
          </LocalizedClientLink>
          <span>/</span>
          <LocalizedClientLink href="/blog" className="hover:text-black transition-colors">
            Blog
          </LocalizedClientLink>
          <span>/</span>
          <span className="text-gray-900 truncate max-w-[200px] sm:max-w-xs">{post.title}</span>
        </nav>

        {/* Article Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            {post.category && (
              <span className="bg-black text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                {post.category}
              </span>
            )}
            <span className="text-xs text-gray-500 font-medium">
              {post.read_time || "4 min read"}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-medium">
              {post.published_at ? new Date(post.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "PRO Care"}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight mb-6">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-lg sm:text-xl text-gray-600 leading-relaxed mb-6 font-normal">
              {post.excerpt}
            </p>
          )}

          <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
            <div className="w-10 h-10 rounded-full bg-gray-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
              PC
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">{post.author || "PRO Care Editorial"}</p>
              <p className="text-xs text-gray-500">Footwear Care Specialists</p>
            </div>
          </div>
        </header>

        {/* Featured Image */}
        {post.featured_image && (
          <div className="w-full rounded-2xl overflow-hidden mb-12 bg-gray-50 border border-gray-100 shadow-md">
            <img
              src={post.featured_image}
              alt={post.title}
              className="w-full h-auto max-h-[600px] object-contain mx-auto block"
            />
          </div>
        )}

        {/* Article Body */}
        <div className="prose max-w-none text-gray-800 text-base sm:text-lg leading-relaxed">
          {renderContent(post.content)}
        </div>

        {/* Bottom CTA Box */}
        <div className="my-14 p-8 rounded-2xl bg-gradient-to-br from-gray-900 to-black text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold mb-2">Upgrade Your Shoe Care Kit</h3>
            <p className="text-sm text-gray-300 max-w-md">
              Discover our range of German & European formulated creams, natural brushes, and protectors.
            </p>
          </div>
          <LocalizedClientLink
            href="/shop"
            className="px-6 py-3.5 rounded-full bg-[#00b5a4] text-white font-bold text-sm hover:bg-[#009b8d] transition-all whitespace-nowrap shadow-lg"
          >
            Shop Shoe Care Range →
          </LocalizedClientLink>
        </div>

        {/* Related Articles */}
        {relatedPosts && relatedPosts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">More Guides from PRO Care</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {relatedPosts.map((rel) => (
                <LocalizedClientLink
                  key={rel.id}
                  href={`/blog/${rel.slug}`}
                  className="group flex flex-col bg-gray-50 hover:bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-md transition-all p-4"
                >
                  <div className="aspect-[16/10] w-full rounded-lg overflow-hidden bg-gray-50 border border-gray-100 mb-3">
                    <img
                      src={rel.featured_image || "/images/landing-page-images/cat-shoecare-new.webp"}
                      alt={rel.title}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00b5a4] mb-1">
                    {rel.category}
                  </span>
                  <h3 className="text-sm font-bold text-gray-900 group-hover:text-neutral-700 line-clamp-2 mb-2">
                    {rel.title}
                  </h3>
                  <span className="text-xs text-gray-500 mt-auto">{rel.read_time}</span>
                </LocalizedClientLink>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
