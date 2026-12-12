import UserService from "../../../Services/UserService.js";
import { sendError } from "../../../../utils/serviceError.js";

/**
 * Cadastro público.
 *
 * Rota: POST /users (sem token)
 * Body: username, profile_name, email, password
 * Resposta: 201 com o usuário criado (sem a senha). O SyncElasticJob atualiza a busca depois.
 */
export default async function CreateUserController(request, response) {
    try {
        const user = await UserService.create(request.body ?? {});

        return response.status(201).json(user);
    } catch (error) {
        return sendError(response, error);
    }
}
