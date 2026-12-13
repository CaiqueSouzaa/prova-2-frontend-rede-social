import type { ReactNode } from "react"

type AuthCardProps = {
    children: ReactNode
}

// Moldura do login e do cadastro (as duas telas sem o menu lateral)
export function AuthCard({ children }: AuthCardProps) {
    return (
        <main className="auth-shell">
            <div className="card auth-card">
                <div className="card-body p-4 p-sm-5">{children}</div>
            </div>
            <p className="small text-body-secondary mt-4 mb-0">Rede Social · Prova 2 de Frontend</p>
        </main>
    )
}
