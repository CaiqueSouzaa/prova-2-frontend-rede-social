import NotificationService from "../../../Services/NotificationService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Marca uma notificação minha como lida.
 *
 * Rota: PUT /me/notifications/:id/read
 * Resposta: a notificação com read_at preenchido.
 */
export default async function ReadNotificationController(request, response) {
    try {
        const notification = await NotificationService.markRead(request.userId, request.params.id);

        return response.json(notification);
    } catch (error) {
        return sendError(response, error);
    }
}
