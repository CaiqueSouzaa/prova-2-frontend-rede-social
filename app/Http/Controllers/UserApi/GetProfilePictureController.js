import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Baixa a foto de perfil de uma pessoa (aparece até em perfil privado).
 *
 * Rota: GET /users/:username/picture
 * Resposta: o arquivo da imagem. A tela baixa com o Axios (responseType "blob") e usa URL.createObjectURL.
 */
export default async function GetProfilePictureController(request, response) {
    try {
        const filePath = await UserService.getPictureByUsername(request.params.username);

        return response.sendFile(filePath);
    } catch (error) {
        return sendError(response, error);
    }
}
