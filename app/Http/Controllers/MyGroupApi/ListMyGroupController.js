import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Os grupos de que participo (a N×N do lado do usuário).
 *
 * Rota: GET /me/groups
 */
export default async function ListMyGroupController(request, response) {
    try {
        const groups = await GroupService.listMine(request.userId);

        return response.json(groups);
    } catch (error) {
        return sendError(response, error);
    }
}
