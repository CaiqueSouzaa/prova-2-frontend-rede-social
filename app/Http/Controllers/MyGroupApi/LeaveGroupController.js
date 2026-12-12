import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Sai de um grupo (desassocia na pivô group_members). O dono não sai do próprio grupo.
 *
 * Rota: DELETE /me/groups/:id
 * Resposta: 204.
 */
export default async function LeaveGroupController(request, response) {
    try {
        await GroupService.leave(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
