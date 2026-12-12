import FollowService from "../../../Services/FollowService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Pedidos para seguir que eu recebi e ainda estão pendentes.
 *
 * Rota: GET /me/follow-requests
 * Resposta: lista de { id, status, follower: {...}, created_at }.
 */
export default async function ListFollowRequestController(request, response) {
    try {
        const requests = await FollowService.listRequests(request.userId);

        return response.json(requests);
    } catch (error) {
        return sendError(response, error);
    }
}
