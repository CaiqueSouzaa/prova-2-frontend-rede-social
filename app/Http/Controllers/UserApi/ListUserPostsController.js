import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Posts de uma pessoa, paginados e com cache no Redis.
 *
 * Rota: GET /users/:username/posts?page=&limit=
 * Resposta: { page, limit, total, next, data } e o cabeçalho X-Cache (HIT ou MISS).
 *           403 se quem está no token não pode ver os posts (perfil privado).
 */
export default async function ListUserPostsController(request, response) {
    try {
        const { data, cache } = await PostService.listByUsername(request.userId, request.params.username, getPagination(request.query));

        response.set("X-Cache", cache);

        return response.json(data);
    } catch (error) {
        return sendError(response, error);
    }
}
