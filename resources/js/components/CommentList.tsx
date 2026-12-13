import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { isCancel } from "axios"
import type { Comment } from "../types/api"
import { commentListApi } from "../api/commentListApi"
import { commentCreateApi } from "../api/commentCreateApi"
import { commentUpdateApi } from "../api/commentUpdateApi"
import { commentDeleteApi } from "../api/commentDeleteApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { timeAgo } from "../utils/formatDate"
import { MAX_COMMENT_TEXT } from "../utils/validation"
import { Avatar } from "./Avatar"
import { Loading } from "./Loading"

type CommentListProps = {
    postId: string
    meId: string | null
    onCountChange: (delta: number) => void
}

const PAGE_SIZE = 20

// Lista aninhada dentro do post: carrega, comenta, edita e exclui os meus comentários
export function CommentList({ postId, meId, onCountChange }: CommentListProps) {
    const [comments, setComments] = useState<Comment[]>([])
    const [nextPage, setNextPage] = useState<number | null>(null)
    const [page, setPage] = useState(1)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState("")
    const [text, setText] = useState("")
    const [isSending, setIsSending] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editText, setEditText] = useState("")

    // Página 1 ao abrir; "Ver mais" pede a próxima e junta no fim
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            setIsLoading(true)
            setError("")

            try {
                const result = await commentListApi(postId, { page, limit: PAGE_SIZE }, controller.signal)
                setComments(current => page === 1 ? result.data : [...current, ...result.data])
                setNextPage(result.next)
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar os comentários"))
            }

            setIsLoading(false)
        }

        load()

        return () => controller.abort()
    }, [postId, page])

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const trimmed = text.trim()

        if (trimmed === "" || trimmed.length > MAX_COMMENT_TEXT) return

        setIsSending(true)
        setError("")

        try {
            const created = await commentCreateApi(postId, { text: trimmed })
            setComments(current => [...current, created])
            setText("")
            onCountChange(1)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível comentar"))
        }

        setIsSending(false)
    }

    function startEdit(comment: Comment) {
        setEditingId(comment.id)
        setEditText(comment.text)
    }

    async function handleSaveEdit(event: FormEvent<HTMLFormElement>, commentId: string) {
        event.preventDefault()
        const trimmed = editText.trim()

        if (trimmed === "" || trimmed.length > MAX_COMMENT_TEXT) return

        try {
            const updated = await commentUpdateApi(commentId, { text: trimmed })
            setComments(current => current.map(comment => comment.id === updated.id ? { ...comment, ...updated } : comment))
            setEditingId(null)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível editar o comentário"))
        }
    }

    async function handleDelete(commentId: string) {
        try {
            await commentDeleteApi(commentId)
            setComments(current => current.filter(comment => comment.id !== commentId))
            onCountChange(-1)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível excluir o comentário"))
        }
    }

    return (
        <div className="comment-list">
            {error !== "" && <div className="small text-danger mb-2" role="alert">{error}</div>}

            {comments.length === 0 && !isLoading && error === "" && (
                <p className="small text-body-secondary mb-2">Nenhum comentário ainda. Seja a primeira pessoa a comentar.</p>
            )}

            <ul className="list-unstyled d-flex flex-column gap-3 mb-3">
                {comments.map(comment => {
                    const isMine = comment.user_id === meId
                    const isEditing = editingId === comment.id

                    return (
                        <li key={comment.id} className="d-flex gap-2">
                            <a href={`/profile?u=${encodeURIComponent(comment.author.username)}`}><Avatar user={comment.author} size={32} /></a>
                            <div className="comment-bubble flex-grow-1">
                                <div className="d-flex justify-content-between align-items-baseline gap-2">
                                    <a className="fw-semibold small text-reset text-decoration-none" href={`/profile?u=${encodeURIComponent(comment.author.username)}`}>
                                        {comment.author.profile_name} <span className="text-body-secondary fw-normal">@{comment.author.username}</span>
                                    </a>
                                    <small className="text-body-secondary text-nowrap">{timeAgo(comment.created_at)}</small>
                                </div>

                                {isEditing && (
                                    <form className="d-flex gap-2 mt-1" onSubmit={event => handleSaveEdit(event, comment.id)}>
                                        <input className="form-control form-control-sm" value={editText} maxLength={MAX_COMMENT_TEXT} onChange={event => setEditText(event.target.value)} aria-label="Editar comentário" autoFocus />
                                        <button type="submit" className="btn btn-primary btn-sm" disabled={editText.trim() === ""}>Salvar</button>
                                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setEditingId(null)}>Cancelar</button>
                                    </form>
                                )}

                                {!isEditing && <p className="mb-0 small text-break">{comment.text}</p>}

                                {isMine && !isEditing && (
                                    <div className="d-flex gap-3 mt-1">
                                        <button type="button" className="btn btn-link btn-sm p-0 text-body-secondary" onClick={() => startEdit(comment)}>Editar</button>
                                        <button type="button" className="btn btn-link btn-sm p-0 text-danger" onClick={() => handleDelete(comment.id)}>Excluir</button>
                                    </div>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ul>

            {isLoading && <Loading label="Carregando comentários..." />}

            {nextPage !== null && !isLoading && (
                <button type="button" className="btn btn-link btn-sm p-0 mb-3" onClick={() => setPage(nextPage)}>Ver mais comentários</button>
            )}

            <form className="d-flex gap-2" onSubmit={handleSubmit}>
                <input
                    className="form-control form-control-sm"
                    placeholder="Escreva um comentário..."
                    value={text}
                    maxLength={MAX_COMMENT_TEXT}
                    onChange={event => setText(event.target.value)}
                    aria-label="Novo comentário"
                />
                <button type="submit" className="btn btn-primary btn-sm text-nowrap" disabled={isSending || text.trim() === ""}>
                    {isSending ? "Enviando..." : "Comentar"}
                </button>
            </form>
        </div>
    )
}
