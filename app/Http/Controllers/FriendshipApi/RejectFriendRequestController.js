import FriendshipService from "../../../Services/FriendshipService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Recusa um pedido de amizade: o pedido é apagado, sem aviso.
 *
 * Rota: POST /me/friend-requests/:id/reject
 * Resposta: 204.
 */
export default async function RejectFriendRequestController(request, response) {
    try {
        await FriendshipService.reject(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
