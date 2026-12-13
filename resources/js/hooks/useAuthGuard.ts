import { useEffect, useState } from "react"
import { hasValidToken } from "../utils/authCookie"

/**
 * Sem token, sem tela: confere o cookie auth_token (existe e não venceu) uma vez, ao abrir a página.
 * Sem ele, volta ao login. Quem valida o token de verdade é a API (401 também volta ao login).
 */
export function useAuthGuard(): boolean {
    const [isAllowed] = useState(hasValidToken)

    useEffect(() => {
        if (isAllowed) return

        window.location.href = "/login"
    }, [isAllowed])

    return isAllowed
}
