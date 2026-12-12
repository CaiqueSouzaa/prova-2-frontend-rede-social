import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * O próprio perfil: o usuário vem só do token (API Contextual).
 *
 * Rota: GET /me
 * Resposta: o usuário com o e-mail (o único lugar em que ele aparece) e sem a senha.
 */
export default async function GetMeController(request, response) {
    try {
        const user = await UserService.findMe(request.userId);

        return response.json(user);
    } catch (error) {
        return sendError(response, error);
    }
}
