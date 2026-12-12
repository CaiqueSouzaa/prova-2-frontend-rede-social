import SearchService from "../../../Services/SearchService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Busca de pessoas no Elasticsearch, por nome de usuário e nome de perfil (com fuzziness).
 *
 * Rota: GET /search/users?q=&page=&limit=
 * Resposta: { page, limit, total, next, data } com os dados públicos (sem e-mail).
 */
export default async function SearchUserController(request, response) {
    try {
        const result = await SearchService.searchUsers(request.query.q, getPagination(request.query));

        return response.json(result);
    } catch (error) {
        return sendError(response, error);
    }
}
