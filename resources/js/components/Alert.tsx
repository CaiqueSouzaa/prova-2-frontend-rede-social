type AlertProps = {
    variant: "success" | "danger" | "warning" | "info"
    message: string
    onClose?: () => void
}

// Mensagem legível de sucesso ou de erro; o X só aparece quando a tela deixa fechar
export function Alert({ variant, message, onClose }: AlertProps) {
    return (
        <div className={`alert alert-${variant} d-flex justify-content-between align-items-center gap-3`} role={variant === "danger" ? "alert" : "status"}>
            <span>{message}</span>
            {onClose && <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose}></button>}
        </div>
    )
}
