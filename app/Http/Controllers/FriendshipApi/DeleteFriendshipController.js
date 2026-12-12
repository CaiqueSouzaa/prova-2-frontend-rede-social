import FriendshipService from "../../../Services/FriendshipService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Desfaz a amizade (aceita) ou cancela o pedido que eu enviei (pendente).
 *
 * Rota: DELETE /me/friendships/:id   (:id da relação, nunca de um usuário)
 * Resposta: 204.
 */
export default async function DeleteFriendshipController(request, response) {
    try {
        await FriendshipService.remove(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
