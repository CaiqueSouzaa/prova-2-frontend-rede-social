import { useRef, useState } from "react"
import type { FormEvent } from "react"
import type { Post } from "../types/api"
import { postCreateApi } from "../api/postCreateApi"
import { postUpdateApi } from "../api/postUpdateApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { MAX_POST_TEXT } from "../utils/validation"
import { ImagePicker } from "./ImagePicker"
import { PostImage } from "./PostImage"
import { Alert } from "./Alert"

type PostFormProps = {
    post?: Post | null
    onSaved: (post: Post) => void
    onCancel?: () => void
}

// Criar (sem post) ou editar (com post): texto, imagem ou os dois. Post vazio não sai da tela
export function PostForm({ post = null, onSaved, onCancel }: PostFormProps) {
    const [text, setText] = useState(post?.text ?? "")
    const [image, setImage] = useState<File | null>(null)
    const [isRemovingImage, setIsRemovingImage] = useState(false)
    const [error, setError] = useState("")
    const [isSaving, setIsSaving] = useState(false)
    const textRef = useRef<HTMLTextAreaElement>(null)

    const isEditing = post !== null
    const trimmed = text.trim()
    const isKeepingImage = post?.image !== null && post?.image !== undefined && !isRemovingImage
    const hasImage = image !== null || isKeepingImage
    const isTooLong = text.length > MAX_POST_TEXT
    const isEmpty = trimmed === "" && !hasImage

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")

        // Validação antes de enviar (a API confere de novo)
        if (isEmpty) {
            setError("Escreva algo ou escolha uma imagem.")
            textRef.current?.focus()
            return
        }

        if (isTooLong) {
            setError(`O texto pode ter até ${MAX_POST_TEXT} caracteres.`)
            return
        }

        setIsSaving(true)

        try {
            const saved = isEditing
                ? await postUpdateApi(post.id, { text: trimmed, image: image ?? undefined, remove_image: isRemovingImage && image === null })
                : await postCreateApi({ text: trimmed === "" ? undefined : trimmed, image: image ?? undefined })

            onSaved(saved)
            setText("")
            setImage(null)
            setIsRemovingImage(false)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível salvar o post"))
        }

        setIsSaving(false)
    }

    return (
        <form className="card post-form" onSubmit={handleSubmit}>
            <div className="card-body d-flex flex-column gap-3">
                <label className="visually-hidden" htmlFor={isEditing ? `post-text-${post.id}` : "post-text-new"}>Texto do post</label>
                <textarea
                    ref={textRef}
                    id={isEditing ? `post-text-${post.id}` : "post-text-new"}
                    className={`form-control ${isTooLong ? "is-invalid" : ""}`}
                    rows={3}
                    placeholder={isEditing ? "Texto do post" : "No que você está pensando?"}
                    value={text}
                    onChange={event => setText(event.target.value)}
                    autoFocus={isEditing}
                ></textarea>

                {isEditing && post.image !== null && image === null && (
                    <div className="d-flex align-items-center gap-3">
                        {!isRemovingImage && <PostImage post={post} className="image-thumb" />}
                        <div className="form-check">
                            <input id={`remove-image-${post.id}`} type="checkbox" className="form-check-input" checked={isRemovingImage} onChange={event => setIsRemovingImage(event.target.checked)} />
                            <label className="form-check-label small" htmlFor={`remove-image-${post.id}`}>Tirar a imagem atual</label>
                        </div>
                    </div>
                )}

                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <ImagePicker file={image} onChange={setImage} label={isEditing && post.image !== null ? "Trocar imagem" : "Adicionar imagem"} />

                    <div className="d-flex align-items-center gap-2 ms-auto">
                        <small className={isTooLong ? "text-danger" : "text-body-secondary"}>{text.length}/{MAX_POST_TEXT}</small>
                        {onCancel && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel} disabled={isSaving}>Cancelar</button>}
                        <button type="submit" className="btn btn-primary btn-sm px-3" disabled={isSaving || isEmpty || isTooLong}>
                            {isSaving ? "Salvando..." : isEditing ? "Salvar" : "Publicar"}
                        </button>
                    </div>
                </div>

                {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}
            </div>
        </form>
    )
}
