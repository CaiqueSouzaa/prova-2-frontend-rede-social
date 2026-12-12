import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Exclui a própria conta e tudo o que é dela (posts, imagens, curtidas, relações, grupos de que é dona...).
 *
 * Rota: DELETE /me
 * Resposta: 204. O SyncElasticJob tira a pessoa da busca.
 */
export default async function DeleteMeController(request, response) {
    try {
        await UserService.remove(request.userId);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
