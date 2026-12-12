import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Lista paginada de grupos, com cache no Redis.
 *
 * Rota: GET /groups?page=&limit=
 * Resposta: { page, limit, total, next, data } e o cabeçalho X-Cache (HIT ou MISS).
 */
export default async function ListGroupController(request, response) {
    try {
        const { data, cache } = await GroupService.list(getPagination(request.query));

        response.set("X-Cache", cache);

        return response.json(data);
    } catch (error) {
        return sendError(response, error);
    }
}
