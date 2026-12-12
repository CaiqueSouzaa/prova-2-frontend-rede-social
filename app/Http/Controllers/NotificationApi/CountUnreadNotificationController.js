import NotificationService from "../../../Services/NotificationService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Quantas notificações não lidas eu tenho (o contador do Header).
 *
 * Rota: GET /me/notifications/unread-count
 * Resposta: { count }
 */
export default async function CountUnreadNotificationController(request, response) {
    try {
        const unread = await NotificationService.unreadCount(request.userId);

        return response.json(unread);
    } catch (error) {
        return sendError(response, error);
    }
}
