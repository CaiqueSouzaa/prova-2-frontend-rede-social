import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Baixa a própria foto de perfil.
 *
 * Rota: GET /me/picture
 * Resposta: o arquivo da imagem, ou 404 se ainda não houver foto.
 */
export default async function GetPictureController(request, response) {
    try {
        const filePath = await UserService.getMyPicture(request.userId);

        return response.sendFile(filePath);
    } catch (error) {
        return sendError(response, error);
    }
}
