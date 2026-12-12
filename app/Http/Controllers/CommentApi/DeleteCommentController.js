import CommentService from "../../../Services/CommentService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Exclui um comentário meu.
 *
 * Rota: DELETE /me/comments/:id
 * Resposta: 204. Comentário de outra pessoa: 404.
 */
export default async function DeleteCommentController(request, response) {
    try {
        await CommentService.remove(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
