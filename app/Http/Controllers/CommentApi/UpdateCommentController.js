import CommentService from "../../../Services/CommentService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Edita um comentário meu.
 *
 * Rota: PUT /me/comments/:id
 * Body: { text }
 * Resposta: o comentário atualizado. Comentário de outra pessoa: 404.
 */
export default async function UpdateCommentController(request, response) {
    try {
        const comment = await CommentService.update(request.userId, request.params.id, request.body ?? {});

        return response.json(comment);
    } catch (error) {
        return sendError(response, error);
    }
}
