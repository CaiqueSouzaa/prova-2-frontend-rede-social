import { useState } from "react"
import type { LikeSummary, Post } from "../types/api"
import { likeCreateApi } from "../api/likeCreateApi"
import { likeDeleteApi } from "../api/likeDeleteApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { timeAgo } from "../utils/formatDate"
import { Avatar } from "./Avatar"
import { PostImage } from "./PostImage"
import { CommentList } from "./CommentList"

type PostCardProps = {
    post: Post
    meId: string | null
    isLiked: boolean
    onLikeChange: (summary: LikeSummary) => void
    onCommentsCountChange: (postId: string, delta: number) => void
    onEdit?: (post: Post) => void
    onDelete?: (post: Post) => Promise<void>
}

// Um post: autor, texto, imagem, curtir (o rótulo muda depois do clique) e os comentários
export function PostCard({ post, meId, isLiked, onLikeChange, onCommentsCountChange, onEdit, onDelete }: PostCardProps) {
    const [isLiking, setIsLiking] = useState(false)
    const [isCommentsOpen, setIsCommentsOpen] = useState(false)
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [error, setError] = useState("")

    const profileHref = `/profile?u=${encodeURIComponent(post.author.username)}`
    const isEdited = post.updated_at !== post.created_at

    // Curtir e descurtir: associa e desassocia na pivô N×N; a API devolve o total novo
    async function handleLike() {
        setIsLiking(true)
        setError("")

        try {
            const summary = isLiked ? await likeDeleteApi(post.id) : await likeCreateApi(post.id)
            onLikeChange(summary)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível curtir agora"))
        }

        setIsLiking(false)
    }

    async function handleDelete() {
        if (!onDelete) return

        setIsDeleting(true)
        setError("")

        try {
            await onDelete(post)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível excluir o post"))
            setIsDeleting(false)
        }
    }

    return (
        <article className="card post-card">
            <div className="card-body">
                <header className="d-flex align-items-center gap-2 mb-2">
                    <a href={profileHref}><Avatar user={post.author} size={42} /></a>
                    <div className="flex-grow-1 lh-sm">
                        <a className="fw-semibold text-reset text-decoration-none" href={profileHref}>{post.author.profile_name}</a>
                        <div className="small text-body-secondary">
                            @{post.author.username} · <time dateTime={post.created_at} title={new Date(post.created_at).toLocaleString("pt-BR")}>{timeAgo(post.created_at)}</time>
                            {isEdited && " · editado"}
                        </div>
                    </div>

                    {(onEdit || onDelete) && !isConfirmingDelete && (
                        <div className="d-flex gap-1">
                            {onEdit && (
                                <button type="button" className="btn btn-light btn-sm" onClick={() => onEdit(post)} title="Editar post">
                                    <i className="fa-solid fa-pen" aria-hidden="true"></i><span className="visually-hidden">Editar</span>
                                </button>
                            )}
                            {onDelete && (
                                <button type="button" className="btn btn-light btn-sm text-danger" onClick={() => setIsConfirmingDelete(true)} title="Excluir post">
                                    <i className="fa-solid fa-trash" aria-hidden="true"></i><span className="visually-hidden">Excluir</span>
                                </button>
                            )}
                        </div>
                    )}
                </header>

                {isConfirmingDelete && (
                    <div className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
                        <span className="small">Excluir este post? A imagem, as curtidas e os comentários vão junto.</span>
                        <div className="d-flex gap-2">
                            <button type="button" className="btn btn-danger btn-sm" disabled={isDeleting} onClick={handleDelete}>{isDeleting ? "Excluindo..." : "Excluir"}</button>
                            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={isDeleting} onClick={() => setIsConfirmingDelete(false)}>Cancelar</button>
                        </div>
                    </div>
                )}

                {post.text && <p className="post-text mb-2">{post.text}</p>}
            </div>

            <PostImage post={post} />

            <div className="card-body pt-2">
                <div className="d-flex align-items-center gap-2">
                    <button
                        type="button"
                        className={`btn btn-sm post-action ${isLiked ? "is-liked" : ""}`}
                        onClick={handleLike}
                        disabled={isLiking}
                        aria-pressed={isLiked}
                    >
                        <i className={`${isLiked ? "fa-solid" : "fa-regular"} fa-heart me-1`} aria-hidden="true"></i>
                        {isLiked ? "Descurtir" : "Curtir"} · {post.likes_count}
                    </button>
                    <button
                        type="button"
                        className="btn btn-sm post-action"
                        onClick={() => setIsCommentsOpen(current => !current)}
                        aria-expanded={isCommentsOpen}
                    >
                        <i className="fa-regular fa-comment me-1" aria-hidden="true"></i>
                        {isCommentsOpen ? "Fechar comentários" : "Comentários"} · {post.comments_count}
                    </button>
                </div>

                {error !== "" && <div className="small text-danger mt-2" role="alert">{error}</div>}

                {isCommentsOpen && (
                    <div className="mt-3 pt-3 border-top">
                        <CommentList postId={post.id} meId={meId} onCountChange={delta => onCommentsCountChange(post.id, delta)} />
                    </div>
                )}
            </div>
        </article>
    )
}
