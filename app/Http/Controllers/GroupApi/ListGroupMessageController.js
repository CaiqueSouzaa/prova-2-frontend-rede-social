import MessageService from "../../../Services/MessageService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Histórico do chat: as últimas mensagens do grupo (só para membros).
 *
 * Rota: GET /groups/:id/messages?limit=
 * Resposta: lista da mais antiga para a mais nova; 403 se não participa do grupo.
 */
export default async function ListGroupMessageController(request, response) {
    try {
        const messages = await MessageService.latestForMember(request.userId, request.params.id, request.query.limit);

        return response.json(messages);
    } catch (error) {
        return sendError(response, error);
    }
}
