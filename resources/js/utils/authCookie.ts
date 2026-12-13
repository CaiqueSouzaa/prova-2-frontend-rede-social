const COOKIE_NAME = 'auth_token'

// O cookie é o único lugar do token: nada de localStorage, sessionStorage ou variável global
export const saveAuthCookie = (token: string, maxAgeSeconds: number): void => {
    document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=${maxAgeSeconds}; SameSite=Strict`
}

export const readAuthCookie = (): string | null => {
    const pair = document.cookie.split('; ').find((item) => item.startsWith(`${COOKIE_NAME}=`))
    return pair?.slice(COOKIE_NAME.length + 1) || null
}

// Sair: o cookie é apagado com max-age=0
export const clearAuthCookie = (): void => {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Strict`
}

// Lê o "exp" do JWT só para decidir se a tela abre; quem valida o token de verdade é a API
const readExpiration = (token: string): number | null => {
    try {
        const [, payload] = token.split('.')
        const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
        return exp ?? null
    } catch {
        return null
    }
}

export const hasValidToken = (): boolean => {
    const token = readAuthCookie()
    if (!token) {
        return false
    }
    const expiration = readExpiration(token)
    return expiration !== null && expiration * 1000 > Date.now()
}
