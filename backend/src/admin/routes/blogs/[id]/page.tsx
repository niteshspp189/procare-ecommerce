import { useParams } from "react-router-dom"
import { BlogArticleEditor } from "../../../components/blog-article-editor"

// Intentionally omits defineRouteConfig so the dedicated edit page stays out of the sidebar menu.
const BlogEditPage = () => {
  const { id } = useParams<{ id: string }>()
  return <BlogArticleEditor postId={id} />
}

export default BlogEditPage
