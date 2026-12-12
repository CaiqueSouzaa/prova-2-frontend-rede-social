import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Perfil de outra pessoa, como quem está no token o vê.
 *
 * Rota: GET /users/:username
 * Resposta: foto, nomes, bio, is_private, can_see_posts, contagens e a relação com quem vê
 *           (follow e friendship, com o id para cancelar, deixar de seguir ou desfazer). Sem e-mail.
 */
export default async function GetProfileController(request, response) {
    try {
        const profile = await UserService.getProfile(request.userId, request.params.username);

        return response.json(profile);
    } catch (error) {
        return sendError(response, error);
    }
}
