import FriendshipService from "../../../Services/FriendshipService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Pede amizade; quem recebe é notificado (friend_request).
 *
 * Rota: POST /me/friend-requests
 * Body: { username }
 * Resposta: 201 com { id, status }. Já existe amizade ou pedido entre os dois: 409.
 */
export default async function CreateFriendRequestController(request, response) {
    try {
        const friendship = await FriendshipService.request(request.userId, request.body?.username);

        return response.status(201).json({ id: friendship.id, status: friendship.status });
    } catch (error) {
        return sendError(response, error);
    }
}
