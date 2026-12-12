import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Edita um grupo (só o dono).
 *
 * Rota: PUT /groups/:id
 * Body: { name, description }
 * Resposta: o grupo atualizado; 403 se não for o dono.
 */
export default async function UpdateGroupController(request, response) {
    try {
        const group = await GroupService.update(request.userId, request.params.id, request.body ?? {});

        return response.json(group);
    } catch (error) {
        return sendError(response, error);
    }
}
