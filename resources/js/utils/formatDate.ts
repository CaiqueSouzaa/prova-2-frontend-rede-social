const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** "agora", "há 5 min", "há 3 h", "há 2 dias" e, passada uma semana, a data */
export function timeAgo(date: string | number): string {
    const time = new Date(date).getTime()
    const elapsed = Date.now() - time

    if (elapsed < MINUTE) return "agora"
    if (elapsed < HOUR) return `há ${Math.floor(elapsed / MINUTE)} min`
    if (elapsed < DAY) return `há ${Math.floor(elapsed / HOUR)} h`
    if (elapsed < 7 * DAY) return `há ${Math.floor(elapsed / DAY)} ${Math.floor(elapsed / DAY) === 1 ? "dia" : "dias"}`

    return new Date(time).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
}

/** Hora do chat: 14:05 */
export function formatTime(date: string | number): string {
    return new Date(date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}
