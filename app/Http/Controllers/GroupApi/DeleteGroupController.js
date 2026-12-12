import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Exclui um grupo (só o dono), com os membros e as mensagens.
 *
 * Rota: DELETE /groups/:id
 * Resposta: 204; 403 se não for o dono.
 */
export default async function DeleteGroupController(request, response) {
    try {
        await GroupService.remove(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
