import PostService from "../../../Services/PostService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Baixa a imagem de um post, se quem está no token pode ver os posts do autor.
 *
 * Rota: GET /posts/:id/image
 * Resposta: o arquivo da imagem; 403 em perfil privado; 404 se o post não tem imagem.
 */
export default async function GetPostImageController(request, response) {
    try {
        const filePath = await PostService.getImagePath(request.userId, request.params.id);

        return response.sendFile(filePath);
    } catch (error) {
        return sendError(response, error);
    }
}
