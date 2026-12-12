import CommentService from "../../../Services/CommentService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Comenta um post e notifica o autor (menos no próprio post).
 *
 * Rota: POST /posts/:id/comments
 * Body: { text }
 * Resposta: 201 com o comentário e o autor.
 */
export default async function CreateCommentController(request, response) {
    try {
        const comment = await CommentService.create(request.userId, request.params.id, request.body ?? {});

        return response.status(201).json(comment);
    } catch (error) {
        return sendError(response, error);
    }
}
