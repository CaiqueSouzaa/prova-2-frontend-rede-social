import { useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react"
import { IMAGE_EXTENSIONS, validateImage } from "../utils/validation"

type ImagePickerProps = {
    file: File | null
    onChange: (file: File | null) => void
    label?: string
    previewClassName?: string
}

// O <input type="file"> fica escondido; o botão aciona o clique nativo dele pela ref.
// A imagem escolhida aparece antes de enviar (URL.createObjectURL), e extensão fora da lista é recusada na hora.
export function ImagePicker({ file, onChange, label = "Escolher imagem", previewClassName = "image-preview" }: ImagePickerProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [error, setError] = useState("")
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    // A URL do preview vive enquanto o arquivo estiver escolhido; trocar ou sair libera a memória
    useEffect(() => {
        if (file === null) {
            setPreviewUrl(null)
            return
        }

        const url = URL.createObjectURL(file)
        setPreviewUrl(url)

        return () => URL.revokeObjectURL(url)
    }, [file])

    function handlePick() {
        fileInputRef.current?.click()
    }

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const picked = event.target.files?.[0] ?? null

        // Limpa o input: escolher o mesmo arquivo de novo dispara o change outra vez
        event.target.value = ""

        if (picked === null) return

        const message = validateImage(picked)
        setError(message)

        if (message !== "") {
            onChange(null)
            return
        }

        onChange(picked)
    }

    function handleClear() {
        setError("")
        onChange(null)
    }

    return (
        <div className="d-flex flex-column gap-2">
            <input ref={fileInputRef} type="file" accept={IMAGE_EXTENSIONS.join(",")} hidden onChange={handleChange} />

            <div className="d-flex align-items-center gap-2 flex-wrap">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handlePick}>
                    <i className="fa-regular fa-image me-1" aria-hidden="true"></i>{label}
                </button>
                <span className="small text-body-secondary text-truncate">{file?.name ?? "Nenhum arquivo"}</span>
                {file && (
                    <button type="button" className="btn btn-link btn-sm text-danger p-0" onClick={handleClear}>Tirar</button>
                )}
            </div>

            {error !== "" && <div className="small text-danger" role="alert">{error}</div>}

            {previewUrl && <img src={previewUrl} alt="Pré-visualização da imagem escolhida" className={previewClassName} />}
        </div>
    )
}
