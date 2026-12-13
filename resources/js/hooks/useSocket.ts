import { useEffect, useState } from "react"
import { getSocket } from "../utils/socket"
import type { AppSocket } from "../utils/socket"

type UseSocketResult = {
    socket: AppSocket
    isConnected: boolean
}

/**
 * A conexão da página com o servidor websocket (a mesma para o Header e para a tela)
 * e se ela está de pé agora. Cada componente registra os eventos que quer ouvir no próprio useEffect.
 */
export function useSocket(): UseSocketResult {
    const [socket] = useState<AppSocket>(getSocket)
    const [isConnected, setIsConnected] = useState(socket.connected)

    useEffect(() => {
        const handleConnect = () => setIsConnected(true)
        const handleDisconnect = () => setIsConnected(false)

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        setIsConnected(socket.connected)

        return () => {
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
        }
    }, [socket])

    return { socket, isConnected }
}
