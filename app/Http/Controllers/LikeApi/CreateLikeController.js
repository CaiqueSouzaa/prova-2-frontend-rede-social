import LikeService from "../../../Services/LikeService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Curte um post (associa na pivô N×N usuário ↔ post).
 *
 * Rota: POST /me/likes
 * Body: { post_id }
 * Resposta: 201 com { post_id, is_liked, likes_count }.
 */
export default async function CreateLikeController(request, response) {
    try {
        const summary = await LikeService.like(request.userId, request.body?.post_id);

        return response.status(201).json(summary);
    } catch (error) {
        return sendError(response, error);
    }
}
