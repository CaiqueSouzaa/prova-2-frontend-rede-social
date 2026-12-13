import { useState } from "react"
import type { FormEvent } from "react"
import type { Me } from "../types/api"
import { mePictureApi } from "../api/mePictureApi"
import { mePictureUploadApi } from "../api/mePictureUploadApi"
import { useAxios } from "../hooks/useAxios"
import { useBlobUrl } from "../hooks/useBlobUrl"
import { getErrorMessage } from "../utils/getErrorMessage"
import { Page } from "./Page"
import { notifyMeUpdated } from "./Header"
import { ImagePicker } from "./ImagePicker"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

// V4 · Upload de imagem: escolhe, vê o preview, envia (FormData) e mostra a foto que a API devolve (blob)
export function PictureApp() {
    const me = useAxios<Me>("/me")
    const [file, setFile] = useState<File | null>(null)
    const [uploadedPicture, setUploadedPicture] = useState<string | null>(null)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")
    const [isSending, setIsSending] = useState(false)

    // A foto atual: o nome do arquivo é a chave; enviar outra troca a chave e baixa de novo
    const pictureName = uploadedPicture ?? me.data?.picture ?? ""
    const current = useBlobUrl(pictureName === "" ? null : signal => mePictureApi(signal), pictureName)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")
        setNotice("")

        if (file === null) {
            setError("Escolha uma imagem antes de enviar.")
            return
        }

        setIsSending(true)

        try {
            const updated = await mePictureUploadApi(file)
            setUploadedPicture(updated.picture)
            setFile(null)
            setNotice("Foto atualizada.")
            notifyMeUpdated()
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível enviar a foto"))
        }

        setIsSending(false)
    }

    return (
        <Page active="picture" title="Minha foto" subtitle="JPG, PNG, GIF ou WEBP, até 5 MB.">
            {me.isLoading && <Loading label="Carregando..." />}
            {me.error !== "" && <Alert variant="danger" message={me.error} />}

            {me.data && (
                <div className="row g-4">
                    <section className="col-md-5">
                        <div className="card h-100">
                            <div className="card-body text-center d-flex flex-column align-items-center justify-content-center gap-3">
                                <h2 className="h6 mb-0">Foto atual</h2>
                                {current.isLoading && <Loading label="Baixando a foto..." />}
                                {current.url && <img src={current.url} alt="Sua foto de perfil" className="picture-current" />}
                                {!current.isLoading && current.url === null && (
                                    <div className="picture-empty"><i className="fa-regular fa-user fa-3x" aria-hidden="true"></i></div>
                                )}
                                {!current.isLoading && pictureName === "" && <p className="small text-body-secondary mb-0">Você ainda não tem foto.</p>}
                                {current.error !== "" && pictureName !== "" && <p className="small text-danger mb-0">{current.error}</p>}
                            </div>
                        </div>
                    </section>

                    <section className="col-md-7">
                        <form className="card h-100" onSubmit={handleSubmit}>
                            <div className="card-body d-flex flex-column gap-3">
                                <h2 className="h6 mb-0">Nova foto</h2>

                                <ImagePicker file={file} onChange={setFile} label="Escolher arquivo" previewClassName="picture-preview" />

                                {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}
                                {notice !== "" && <Alert variant="success" message={notice} onClose={() => setNotice("")} />}

                                <button type="submit" className="btn btn-primary align-self-start" disabled={isSending || file === null}>
                                    {isSending ? "Enviando..." : "Enviar foto"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </Page>
    )
}
