import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Lista paginada de pessoas (só os dados públicos: sem e-mail e sem senha), com cache no Redis.
 *
 * Rota: GET /users?page=&limit=
 * Resposta: { page, limit, total, next, data } e o cabeçalho X-Cache (HIT ou MISS).
 */
export default async function ListUserController(request, response) {
    try {
        const { data, cache } = await UserService.list(getPagination(request.query));

        response.set("X-Cache", cache);

        return response.json(data);
    } catch (error) {
        return sendError(response, error);
    }
}
