// As mesmas regras da API (UserService), conferidas na tela antes de enviar
export const USERNAME_PATTERN = /^[a-z0-9_.]{1,45}$/
export const MAX_PROFILE_NAME = 45
export const MAX_BIO = 300
export const MAX_POST_TEXT = 2000
export const MAX_COMMENT_TEXT = 1000
export const MAX_GROUP_NAME = 80
export const MAX_GROUP_DESCRIPTION = 500
export const MIN_PASSWORD = 6

// As mesmas do VerifyImageMiddleware
export const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"]
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Mensagem do nome de usuário, ou "" quando está certo */
export const validateUsername = (username: string): string => {
    if (username === "") return "Escolha um nome de usuário."
    if (username.length > 45) return "O nome de usuário pode ter até 45 caracteres."
    if (!USERNAME_PATTERN.test(username)) return "Use só letras minúsculas, números, ponto e sublinhado (_), sem espaço."

    return ""
}

export const validateProfileName = (profileName: string): string => {
    if (profileName.trim() === "") return "Escreva o nome que aparece no perfil."
    if (profileName.length > MAX_PROFILE_NAME) return `O nome de perfil pode ter até ${MAX_PROFILE_NAME} caracteres.`

    return ""
}

/** Mensagem da imagem escolhida, ou "" quando a extensão e o tamanho servem */
export const validateImage = (file: File): string => {
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase()

    if (!IMAGE_EXTENSIONS.includes(extension)) return `Extensão inválida. Permitidas: ${IMAGE_EXTENSIONS.join(", ")}`
    if (file.size > MAX_IMAGE_BYTES) return "A imagem pode ter até 5 MB."

    return ""
}
