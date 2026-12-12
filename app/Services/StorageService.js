import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import CONSTANTS from '../../bootstrap/config.js'

/**
 * Imagens em storage/: storage/users (fotos de perfil) e storage/posts (imagens dos posts).
 * O nome do arquivo é sempre um UUID gerado pelo servidor; o nome original do upload é descartado.
 */
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function folderPath(folder) {
    return path.join(CONSTANTS.DIR, 'storage', folder)
}

function filePath(folder, fileName) {
    return path.join(folderPath(folder), fileName)
}

/** Grava o arquivo do upload (express-fileupload) e devolve o nome novo */
async function save(folder, file) {
    const fileName = `${randomUUID()}${path.extname(file.name).toLowerCase()}`

    await fs.mkdir(folderPath(folder), { recursive: true })
    await file.mv(filePath(folder, fileName))

    return fileName
}

/** Grava bytes já prontos (o seed gera as imagens de exemplo) e devolve o nome novo */
async function saveBuffer(folder, buffer, extension) {
    const fileName = `${randomUUID()}${extension}`

    await fs.mkdir(folderPath(folder), { recursive: true })
    await fs.writeFile(filePath(folder, fileName), buffer)

    return fileName
}

/** Apaga o arquivo; nome vazio ou arquivo que já não existe não é erro */
async function remove(folder, fileName) {
    if (!fileName) {
        return
    }

    await fs.rm(filePath(folder, fileName), { force: true })
}

/** Caminho do arquivo para o Controller entregar com sendFile; null se não houver arquivo */
async function find(folder, fileName) {
    if (!fileName) {
        return null
    }

    const target = filePath(folder, fileName)

    try {
        await fs.access(target)
        return target
    } catch {
        return null
    }
}

export default {
    ALLOWED_EXTENSIONS,
    MAX_IMAGE_BYTES,
    save,
    saveBuffer,
    remove,
    find
}
