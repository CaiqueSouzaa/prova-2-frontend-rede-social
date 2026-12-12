import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Exclui um post meu (e a imagem, os comentários, as curtidas e as notificações dele).
 *
 * Rota: DELETE /me/posts/:id
 * Resposta: 204. Post de outra pessoa: 404.
 */
export default async function DeletePostController(request, response) {
    try {
        await PostService.remove(request.userId, request.params.id);

        return response.status(204).send();
    } catch (error) {
        return sendError(response, error);
    }
}
