import { isUuid } from "../../../utils/uuid.js";

/**
 * Confere os ids da URL (:id, :postId) antes de chegarem ao banco: todo id público é UUID v4.
 * Registrado com router.param, roda para cada rota que tem o parâmetro; fora do formato, 400.
 */
export default function VerifyUuidMiddleware(request, response, next, value) {
    if (!isUuid(value)) {
        return response.status(400).json({
            error: "Id inválido: precisa ser um UUID."
        });
    }

    return next();
}
