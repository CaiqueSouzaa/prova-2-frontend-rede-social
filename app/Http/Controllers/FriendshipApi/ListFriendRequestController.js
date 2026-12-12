import FriendshipService from "../../../Services/FriendshipService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Pedidos de amizade que eu recebi e ainda estão pendentes.
 *
 * Rota: GET /me/friend-requests
 * Resposta: lista de { id, status, requester: {...}, created_at }.
 */
export default async function ListFriendRequestController(request, response) {
    try {
        const requests = await FriendshipService.listRequests(request.userId);

        return response.json(requests);
    } catch (error) {
        return sendError(response, error);
    }
}
