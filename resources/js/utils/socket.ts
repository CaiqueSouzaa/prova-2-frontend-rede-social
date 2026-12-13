import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type { ClientToServerEvents, ServerToClientEvents } from "../types/chat"

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

/**
 * Abre um túnel novo com o servidor websocket.
 * Só WebSocket, sem polling: o nginx reparte as conexões entre as réplicas sem sticky.
 * O cookie auth_token vai sozinho no handshake (withCredentials): o servidor lê o usuário dele, nunca do payload.
 */
export function createSocket(): AppSocket {
    return io({ transports: ["websocket"], withCredentials: true })
}

// A conexão da página: o Header (notificações) e a tela de notificações usam a mesma
const connection: { socket: AppSocket | null } = { socket: null }

export function getSocket(): AppSocket {
    if (connection.socket) {
        return connection.socket
    }

    connection.socket = createSocket()

    return connection.socket
}

/** Sair: fecha o túnel da página antes de voltar ao login */
export function closeSocket(): void {
    connection.socket?.disconnect()
    connection.socket = null
}
