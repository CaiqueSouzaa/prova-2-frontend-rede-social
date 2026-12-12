/**
 * Erro de regra de negócio: o Service lança com o status HTTP e a mensagem que a tela mostra
 * (ex.: serviceError(409, 'Nome de usuário não disponível para uso.')).
 */
export function serviceError(status, message) {
    const error = new Error(message)
    error.status = status

    return error
}

/**
 * Resposta de erro do Controller: erro de regra (com status) volta com a mensagem do Service;
 * qualquer outro é inesperado e vira 500, como nos controllers do curso.
 */
export function sendError(response, error) {
    if (error.status) {
        return response.status(error.status).json({ error: error.message })
    }

    console.error(error)

    return response.status(500).json({ error: 'Internal server error' })
}
