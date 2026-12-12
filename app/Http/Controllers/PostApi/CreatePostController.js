import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Cria um post com texto, imagem ou os dois. O autor vem do token, nunca do corpo.
 *
 * Rota: POST /me/posts
 * Body: multipart/form-data com "text" e/ou o arquivo "image"
 * Resposta: 201 com o post criado.
 */
export default async function CreatePostController(request, response) {
    try {
        const post = await PostService.create(request.userId, request.body ?? {}, request.files?.image ?? null);

        return response.status(201).json(post);
    } catch (error) {
        return sendError(response, error);
    }
}
