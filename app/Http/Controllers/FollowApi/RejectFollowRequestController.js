import FollowService from "../../../Services/FollowService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Recusa um pedido para seguir: o pedido é apagado, sem aviso.
 *
 * Rota: POST /me/follow-requests/:id/reject
 * Resposta: 204.
 */
export default async function RejectFollowRequestController(request, response) {
    try {
        await FollowService.reject(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
