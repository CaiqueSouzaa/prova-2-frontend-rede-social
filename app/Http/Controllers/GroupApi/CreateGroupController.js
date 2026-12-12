import GroupService from "../../../Services/GroupService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Cria um grupo: quem cria vira dono e membro.
 *
 * Rota: POST /groups
 * Body: { name, description }
 * Resposta: 201 com o grupo.
 */
export default async function CreateGroupController(request, response) {
    try {
        const group = await GroupService.create(request.userId, request.body ?? {});

        return response.status(201).json(group);
    } catch (error) {
        return sendError(response, error);
    }
}
