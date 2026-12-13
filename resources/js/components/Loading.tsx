type LoadingProps = {
    label?: string
}

// O estado "carregando" de toda tela que fala com a API
export function Loading({ label = "Carregando..." }: LoadingProps) {
    return (
        <div className="d-flex align-items-center gap-2 text-body-secondary py-4 justify-content-center" role="status">
            <span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
            <span>{label}</span>
        </div>
    )
}
