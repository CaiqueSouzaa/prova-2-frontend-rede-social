import LikeService from "../../../Services/LikeService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Descurte um post (desassocia na pivô N×N) e apaga a notificação daquela curtida.
 *
 * Rota: DELETE /me/likes/:postId
 * Resposta: { post_id, is_liked, likes_count }.
 */
export default async function DeleteLikeController(request, response) {
    try {
        const summary = await LikeService.unlike(request.userId, request.params.postId);

        return response.json(summary);
    } catch (error) {
        return sendError(response, error);
    }
}
