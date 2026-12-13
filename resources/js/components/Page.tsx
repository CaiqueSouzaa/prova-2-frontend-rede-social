import type { ReactNode } from "react"
import { Header } from "./Header"
import type { PageKey } from "./Header"

type PageProps = {
    active: PageKey
    title: string
    subtitle?: string
    actions?: ReactNode
    width?: "narrow" | "wide"
    unreadCount?: number
    children: ReactNode
}

// Layout das telas logadas: o menu lateral (Header) e a coluna de conteúdo no centro
export function Page({ active, title, subtitle, actions, width = "narrow", unreadCount, children }: PageProps) {
    return (
        <div className="app-shell">
            <Header active={active} unreadCount={unreadCount} />

            <main className="app-main">
                <div className={`app-content app-content-${width}`}>
                    <div className="app-page-head">
                        <div>
                            <h1 className="h4 mb-0">{title}</h1>
                            {subtitle && <p className="text-body-secondary mb-0 small">{subtitle}</p>}
                        </div>
                        {actions}
                    </div>

                    {children}
                </div>
            </main>
        </div>
    )
}
