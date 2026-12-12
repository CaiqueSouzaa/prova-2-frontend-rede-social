import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Edita um post meu: texto, imagem nova ou tirar a imagem.
 *
 * Rota: PUT /me/posts/:id
 * Body: multipart/form-data com "text", o arquivo "image" e/ou remove_image=true
 * Resposta: o post atualizado. Post de outra pessoa: 404.
 */
export default async function UpdatePostController(request, response) {
    try {
        const post = await PostService.update(request.userId, request.params.id, request.body ?? {}, request.files?.image ?? null);

        return response.json(post);
    } catch (error) {
        return sendError(response, error);
    }
}
