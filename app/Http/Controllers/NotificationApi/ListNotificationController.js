import NotificationService from "../../../Services/NotificationService.js";
import { sendError } from "../../../../utils/serviceError.js";
import { getPagination } from "../../../../utils/pagination.js";

/**
 * Minhas notificações, das mais novas para as mais antigas.
 *
 * Rota: GET /me/notifications?page=&limit=
 * Resposta: { page, limit, total, next, data }
 */
export default async function ListNotificationController(request, response) {
    try {
        const notifications = await NotificationService.list(request.userId, getPagination(request.query));

        return response.json(notifications);
    } catch (error) {
        return sendError(response, error);
    }
}
