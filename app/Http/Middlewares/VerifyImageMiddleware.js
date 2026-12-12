import path from 'path';
import StorageService from "../../Services/StorageService.js";

/**
 * Middleware para validar o arquivo de imagem antes do upload (campo "image" do multipart/form-data).
 *
 * Verificações realizadas, se veio arquivo:
 * - Apenas um arquivo foi enviado
 * - Extensão é válida (jpg, jpeg, png, gif, webp)
 * - Tamanho até 5 MB
 *
 * Sem arquivo, segue: o post pode ser só texto, e a foto de perfil confere a falta no Service.
 */
export default function VerifyImageMiddleware(request, response, next) {
    const image = request.files?.image;

    if (!image) {
        return next();
    }

    // Valida se é um arquivo válido (não é array)
    if (Array.isArray(image)) {
        return response.status(400).json({
            error: "Envie só uma imagem."
        });
    }

    // Valida extensão do arquivo (apenas imagens)
    const fileExtension = path.extname(image.name).toLowerCase();

    if (!StorageService.ALLOWED_EXTENSIONS.includes(fileExtension)) {
        return response.status(400).json({
            error: `Extensão inválida. Permitidas: ${StorageService.ALLOWED_EXTENSIONS.join(', ')}`
        });
    }

    // O express-fileupload corta o arquivo no limite e marca truncated
    if (image.truncated || image.size > StorageService.MAX_IMAGE_BYTES) {
        return response.status(400).json({
            error: "A imagem pode ter até 5 MB."
        });
    }

    return next();
}
