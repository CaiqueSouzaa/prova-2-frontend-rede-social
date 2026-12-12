import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Meus posts, paginados.
 *
 * Rota: GET /me/posts?page=&limit=
 * Resposta: { page, limit, total, next, data }
 */
export default async function ListMyPostsController(request, response) {
    try {
        const posts = await PostService.listMine(request.userId, getPagination(request.query));

        return response.json(posts);
    } catch (error) {
        return sendError(response, error);
    }
}
