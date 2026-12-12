import FriendshipService from "../../../Services/FriendshipService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Aceita um pedido de amizade; quem pediu recebe friend_accepted.
 *
 * Rota: POST /me/friend-requests/:id/accept
 * Resposta: a amizade, agora "accepted".
 */
export default async function AcceptFriendRequestController(request, response) {
    try {
        const friendship = await FriendshipService.accept(request.userId, request.params.id);

        return response.json(friendship);
    } catch (error) {
        return sendError(response, error);
    }
}
