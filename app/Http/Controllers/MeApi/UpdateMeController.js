import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Edita o próprio perfil.
 *
 * Rota: PUT /me
 * Body: username, profile_name, bio, is_private
 * Resposta: o usuário atualizado. Nome de usuário já usado: 409.
 */
export default async function UpdateMeController(request, response) {
    try {
        const user = await UserService.update(request.userId, request.body ?? {});

        return response.json(user);
    } catch (error) {
        return sendError(response, error);
    }
}
