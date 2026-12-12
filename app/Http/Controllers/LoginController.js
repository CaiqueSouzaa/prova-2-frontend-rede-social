import AuthService from "../../Services/AuthService.js";
import { sendError } from "../../../utils/serviceError.js";

/**
 * Faz login de um usuário e gera um JWT.
 *
 * Rota: POST /login (pública)
 * Body esperado (application/x-www-form-urlencoded, enviado com URLSearchParams):
 *   - email: email do usuário
 *   - password: senha do usuário (em texto plano)
 *
 * Resposta:
 *   - token: JWT contendo o UUID do usuário
 *   - max_age: quantos segundos o token vale (o frontend grava o cookie auth_token com esse max-age)
 */
export default async function LoginController(request, response) {
    try {
        const { email, password } = request.body ?? {};

        const session = await AuthService.login(email, password);

        return response.status(200).json(session);
    } catch (error) {
        return sendError(response, error);
    }
}
