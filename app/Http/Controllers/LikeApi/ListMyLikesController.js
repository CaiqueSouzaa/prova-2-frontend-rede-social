import LikeService from "../../../Services/LikeService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Quais destes posts eu curti (a lista de posts fica em cache; a curtida é por pessoa e fica fora dele).
 *
 * Rota: GET /me/likes?post_ids=<uuid>,<uuid>
 * Resposta: { post_ids: [...] } com os que eu curti.
 */
export default async function ListMyLikesController(request, response) {
    try {
        const postIds = String(request.query.post_ids ?? "").split(",").filter(Boolean);

        const likedIds = await LikeService.likedAmong(request.userId, postIds);

        return response.json({ post_ids: likedIds });
    } catch (error) {
        return sendError(response, error);
    }
}
