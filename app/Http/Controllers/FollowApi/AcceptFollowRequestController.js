import FollowService from "../../../Services/FollowService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Aceita um pedido para seguir; quem pediu recebe follow_accepted.
 *
 * Rota: POST /me/follow-requests/:id/accept
 * Resposta: o pedido, agora "accepted".
 */
export default async function AcceptFollowRequestController(request, response) {
    try {
        const follow = await FollowService.accept(request.userId, request.params.id);

        return response.json(follow);
    } catch (error) {
        return sendError(response, error);
    }
}
