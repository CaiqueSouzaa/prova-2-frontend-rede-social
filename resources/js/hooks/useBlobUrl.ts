import { useEffect, useRef, useState } from "react"
import { isCancel } from "axios"
import { getErrorMessage } from "../utils/getErrorMessage"

export type BlobLoader = (signal: AbortSignal) => Promise<Blob>

type UseBlobUrlResult = {
    url: string | null
    error: string
    isLoading: boolean
}

/**
 * Baixa uma imagem protegida pelo cookie (o <img src> não manda o cookie da API Contextual de outro jeito)
 * e devolve uma URL local criada com URL.createObjectURL.
 *
 * - key: troca quando a imagem muda (ex.: o nome do arquivo); "" deixa o hook parado.
 * - A limpeza cancela o download e libera a URL (URL.revokeObjectURL) ao sair da tela ou trocar de imagem.
 */
export function useBlobUrl(load: BlobLoader | null, key: string): UseBlobUrlResult {
    const [url, setUrl] = useState<string | null>(null)
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(load !== null && key !== "")
    const loadRef = useRef(load)

    useEffect(() => {
        loadRef.current = load
    })

    useEffect(() => {
        const loader = loadRef.current

        if (loader === null || key === "") {
            setUrl(null)
            setIsLoading(false)
            return
        }

        const controller = new AbortController()
        const created: { url: string | null } = { url: null }

        async function run(currentLoader: BlobLoader) {
            setIsLoading(true)
            setError("")

            try {
                const blob = await currentLoader(controller.signal)

                // A tela saiu (ou a imagem trocou) enquanto baixava: não cria uma URL que ninguém vai liberar
                if (controller.signal.aborted) return

                created.url = URL.createObjectURL(blob)
                setUrl(created.url)
            } catch (err) {
                if (isCancel(err)) return
                setUrl(null)
                setError(getErrorMessage(err, "Não foi possível carregar a imagem"))
            }

            setIsLoading(false)
        }

        run(loader)

        return () => {
            controller.abort()

            if (created.url) URL.revokeObjectURL(created.url)
        }
    }, [key])

    return { url, error, isLoading }
}
