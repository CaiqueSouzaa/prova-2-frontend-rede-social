import FollowService from "../../../Services/FollowService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Deixa de seguir (relação aceita) ou cancela o pedido para seguir (pendente).
 *
 * Rota: DELETE /me/following/:id   (:id da relação, nunca de um usuário)
 * Resposta: 204.
 */
export default async function DeleteFollowController(request, response) {
    try {
        await FollowService.unfollow(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
