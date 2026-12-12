import CommentService from "../../../Services/CommentService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Comentários de um post, paginados, do mais antigo para o mais novo.
 *
 * Rota: GET /posts/:id/comments?page=&limit=
 * Resposta: { page, limit, total, next, data }; 403 se não pode ver os posts do autor.
 */
export default async function ListCommentController(request, response) {
    try {
        const comments = await CommentService.list(request.userId, request.params.id, getPagination(request.query));

        return response.json(comments);
    } catch (error) {
        return sendError(response, error);
    }
}
