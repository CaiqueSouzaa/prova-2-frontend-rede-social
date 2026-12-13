import type { ReactNode } from "react"
import type { LikeSummary, Post } from "../types/api"
import { useLikedPosts } from "../hooks/useLikedPosts"
import { PostCard } from "./PostCard"

type PostFeedProps = {
    posts: Post[]
    meId: string | null
    emptyText: string
    onUpdate: (post: Post) => void
    onEdit?: (post: Post) => void
    onDelete?: (post: Post) => Promise<void>
    editingId?: string | null
    renderEditor?: (post: Post) => ReactNode
}

// A lista de posts da V2 e da V5: o estado da lista fica em quem chama (estado levantado);
// aqui só se junta quais eu curti e se devolve o post atualizado depois de curtir ou comentar
export function PostFeed({ posts, meId, emptyText, onUpdate, onEdit, onDelete, editingId = null, renderEditor }: PostFeedProps) {
    const { likedIds, setLiked } = useLikedPosts(posts)

    function handleLikeChange(summary: LikeSummary) {
        setLiked(summary.post_id, summary.is_liked)

        const post = posts.find(item => item.id === summary.post_id)
        if (post) onUpdate({ ...post, likes_count: summary.likes_count })
    }

    function handleCommentsCountChange(postId: string, delta: number) {
        const post = posts.find(item => item.id === postId)
        if (post) onUpdate({ ...post, comments_count: post.comments_count + delta })
    }

    if (posts.length === 0) {
        return (
            <div className="card card-body text-center text-body-secondary py-5">
                <i className="fa-regular fa-note-sticky fa-2x align-self-center mb-2" aria-hidden="true"></i>
                <p className="mb-0">{emptyText}</p>
            </div>
        )
    }

    return (
        <div className="d-flex flex-column gap-3">
            {posts.map(post => {
                if (editingId === post.id && renderEditor) {
                    return <div key={post.id}>{renderEditor(post)}</div>
                }

                return (
                    <PostCard
                        key={post.id}
                        post={post}
                        meId={meId}
                        isLiked={likedIds.includes(post.id)}
                        onLikeChange={handleLikeChange}
                        onCommentsCountChange={handleCommentsCountChange}
                        onEdit={onEdit}
                        onDelete={onDelete}
                    />
                )
            })}
        </div>
    )
}
