import FollowService from "../../../Services/FollowService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Segue alguém: perfil público vale na hora; perfil privado vira pedido pendente.
 *
 * Rota: POST /me/following
 * Body: { username }
 * Resposta: 201 com { id, status } (o id serve para cancelar ou deixar de seguir).
 */
export default async function CreateFollowController(request, response) {
    try {
        const follow = await FollowService.follow(request.userId, request.body?.username);

        return response.status(201).json({ id: follow.id, status: follow.status });
    } catch (error) {
        return sendError(response, error);
    }
}
