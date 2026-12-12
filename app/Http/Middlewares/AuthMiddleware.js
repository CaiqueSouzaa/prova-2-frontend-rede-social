import AuthService from "../../Services/AuthService.js";

/**
 * Middleware para autenticação via JWT, vindo do cookie auth_token.
 *
 * Protege todas as rotas, menos POST /login e POST /users (cadastro).
 * O ParseCookiesMiddleware já deixou os cookies em request.cookies.
 *
 * Se válido:
 *   - Armazena o id do usuário (UUID) em request.userId: a API Contextual (/me)
 *     nunca recebe o id do usuário pela URL nem pelo corpo
 *   - Passa o controle para o próximo middleware/controlador
 *
 * Se ausente, inválido ou expirado:
 *   - Retorna erro 401 com a mensagem de cada caso
 */
export default function AuthMiddleware(request, response, next) {
    const token = request.cookies?.auth_token;

    if (!token) {
        return response.status(401).json({
            error: "Token ausente"
        });
    }

    try {
        request.userId = AuthService.verifyToken(token);

        return next();
    } catch (error) {
        const message = (error.name === "TokenExpiredError") ? "Token expirado" : "Token inválido";

        return response.status(401).json({
            error: message
        });
    }
}
