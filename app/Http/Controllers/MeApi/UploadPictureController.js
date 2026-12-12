import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Envia a foto de perfil.
 *
 * Rota: POST /me/picture
 * Body: multipart/form-data com o campo "image"
 *
 * Obs: VerifyImageMiddleware valida extensão e tamanho antes deste controlador.
 */
export default async function UploadPictureController(request, response) {
    try {
        const user = await UserService.updatePicture(request.userId, request.files?.image);

        return response.json(user);
    } catch (error) {
        return sendError(response, error);
    }
}
