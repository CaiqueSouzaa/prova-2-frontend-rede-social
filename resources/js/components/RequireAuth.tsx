import type { ReactNode } from "react"
import { useAuthGuard } from "../hooks/useAuthGuard"

type RequireAuthProps = {
    children: ReactNode
}

// Sem token, sem tela: a página nem monta (e nem chama a API) sem o cookie auth_token válido
export function RequireAuth({ children }: RequireAuthProps) {
    const isAllowed = useAuthGuard()

    return isAllowed ? <>{children}</> : null
}
