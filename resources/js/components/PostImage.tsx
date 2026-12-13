import type { Post } from "../types/api"
import { postImageApi } from "../api/postImageApi"
import { useBlobUrl } from "../hooks/useBlobUrl"

type PostImageProps = {
    post: Pick<Post, "id" | "image">
    className?: string
}

// A imagem do post vem da API como Blob (a API confere se posso ver os posts do autor)
export function PostImage({ post, className = "post-image" }: PostImageProps) {
    const { url, error, isLoading } = useBlobUrl(signal => postImageApi(post.id, signal), post.image ?? "")

    if (post.image === null) {
        return null
    }

    if (isLoading) {
        return <div className={`${className} post-image-placeholder placeholder-glow`}><span className="placeholder w-100 h-100"></span></div>
    }

    if (error !== "" || url === null) {
        return <div className="small text-danger py-2">{error || "Imagem indisponível."}</div>
    }

    return <img src={url} alt="Imagem do post" className={className} loading="lazy" />
}
