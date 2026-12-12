import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Entra em vários grupos de uma vez (associa na pivô group_members).
 *
 * Rota: POST /me/groups
 * Body: { group_ids: [uuid, uuid, ...] }
 * Resposta: 201 com { added, existing }.
 */
export default async function JoinGroupController(request, response) {
    try {
        const result = await GroupService.join(request.userId, request.body?.group_ids);

        return response.status(201).json(result);
    } catch (error) {
        return sendError(response, error);
    }
}
