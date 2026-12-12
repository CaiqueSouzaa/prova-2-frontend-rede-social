import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Um grupo, com o dono e quantos membros tem.
 *
 * Rota: GET /groups/:id
 */
export default async function GetGroupController(request, response) {
    try {
        const group = await GroupService.find(request.params.id);

        return response.json(group);
    } catch (error) {
        return sendError(response, error);
    }
}
