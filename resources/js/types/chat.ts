import type { Member, Notification } from "./api"

/**
 * Os Events do websocket tipados: o Socket do Socket.IO recebe as duas interfaces como parâmetros de tipo
 * (Socket<ServerToClientEvents, ClientToServerEvents>), e um nome ou payload errado não compila.
 * Todo payload que volta do servidor traz a sala (room) para onde foi entregue.
 */

/** Quem está online num grupo (a presença fica no Redis) */
export type OnlineUser = Member

export interface ChatOnlinePayload {
    room: string
    groupId: string
    users: OnlineUser[]
}

/** A mensagem que volta do exchange: o servidor carimba quem mandou (do token) e a hora */
export interface ChatMessagePayload {
    room: string
    groupId: string
    userId: string
    username: string
    text: string
    sentAt: number
}

export interface ChatTypingPayload {
    room: string
    groupId: string
    userId: string
    username: string
}

/** Deixei de participar (saí em outra aba ou o grupo foi excluído): o servidor já me tirou da sala leaveRoom */
export interface ChatLeftPayload {
    room: string
    leaveRoom: string
    groupId: string
}

export interface ChatErrorPayload {
    room: string
    message: string
}

export interface NotificationPayload {
    room: string
    notification: Notification
}

/** O que o servidor emite para o navegador */
export interface ServerToClientEvents {
    "chat:online": (payload: ChatOnlinePayload) => void
    "chat:message": (payload: ChatMessagePayload) => void
    "chat:typing": (payload: ChatTypingPayload) => void
    "chat:left": (payload: ChatLeftPayload) => void
    "chat:error": (payload: ChatErrorPayload) => void
    "notification:new": (payload: NotificationPayload) => void
}

/** O que o navegador emite: só o grupo e o texto. Quem é a pessoa, o servidor tira do token */
export interface ClientToServerEvents {
    "chat:join": (payload: { groupId: string }) => void
    "chat:message": (payload: { groupId: string; text: string }) => void
    "chat:typing": (payload: { groupId: string }) => void
}

/** Uma linha do chat na tela: o histórico (GET /groups/:id/messages) e o que chega ao vivo viram o mesmo formato */
export interface ChatLine {
    key: string
    userId: string
    username: string
    text: string
    sentAt: number
}
