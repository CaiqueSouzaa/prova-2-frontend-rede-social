import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { isCancel } from "axios"
import type { Group, Message } from "../types/api"
import type { ChatErrorPayload, ChatLeftPayload, ChatLine, ChatMessagePayload, ChatOnlinePayload, ChatTypingPayload, OnlineUser } from "../types/chat"
import { groupMessageListApi } from "../api/groupMessageListApi"
import { createSocket } from "../utils/socket"
import type { AppSocket } from "../utils/socket"
import { getErrorMessage } from "../utils/getErrorMessage"
import { formatTime } from "../utils/formatDate"
import { MAX_COMMENT_TEXT } from "../utils/validation"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

type ChatRoomProps = {
    group: Group
    meId: string
}

type TypingEntry = {
    username: string
    until: number
}

const HISTORY_LIMIT = 50
const TYPING_EMIT_MS = 2000
const TYPING_SHOW_MS = 3000
const MAX_MESSAGE = MAX_COMMENT_TEXT

// Histórico e tempo real viram o mesmo formato. A chave é quem + quando: o SaveMessageJob grava
// created_at = sentAt, então a mesma mensagem vinda dos dois lados não aparece duas vezes
const lineFromMessage = (message: Message): ChatLine => {
    const sentAt = new Date(message.created_at).getTime()

    return { key: `${message.user_id}-${sentAt}`, userId: message.user_id, username: message.author.username, text: message.text, sentAt }
}

const lineFromPayload = ({ userId, username, text, sentAt }: ChatMessagePayload): ChatLine => ({ key: `${userId}-${sentAt}`, userId, username, text, sentAt })

const mergeLines = (...lists: ChatLine[][]): ChatLine[] => {
    const byKey = new Map(lists.flat().map(line => [line.key, line]))

    return [...byKey.values()].sort((first, second) => first.sentAt - second.sentAt)
}

const typingText = (names: string[]): string => {
    if (names.length === 0) return ""
    if (names.length === 1) return `@${names[0]} está digitando...`

    return `${names.map(name => `@${name}`).join(", ")} estão digitando...`
}

// V9 · Uma sala do chat. Cada grupo monta um ChatRoom novo (key={group.id}): o túnel abre ao montar e fecha na limpeza
export function ChatRoom({ group, meId }: ChatRoomProps) {
    const socketRef = useRef<AppSocket | null>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const lastTypingRef = useRef(0)
    const [lines, setLines] = useState<ChatLine[]>([])
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [typing, setTyping] = useState<Record<string, TypingEntry>>({})
    const [isConnected, setIsConnected] = useState(false)
    const [isJoined, setIsJoined] = useState(false)
    const [hasLeft, setHasLeft] = useState(false)
    const [isLoadingHistory, setIsLoadingHistory] = useState(true)
    const [error, setError] = useState("")
    const [text, setText] = useState("")

    // Histórico: as últimas mensagens gravadas pelo worker
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            setIsLoadingHistory(true)

            try {
                const messages = await groupMessageListApi(group.id, HISTORY_LIMIT, controller.signal)
                setLines(current => mergeLines(messages.map(lineFromMessage), current))
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar o histórico"))
            }

            setIsLoadingHistory(false)
        }

        load()

        return () => controller.abort()
    }, [group.id])

    // O túnel: conecta, entra na sala (de novo a cada reconexão) e ouve os eventos da sala
    useEffect(() => {
        const socket = createSocket()
        const groupId = group.id
        socketRef.current = socket

        const handleConnect = () => {
            setIsConnected(true)
            socket.emit("chat:join", { groupId })
        }

        const handleDisconnect = () => {
            setIsConnected(false)
            setIsJoined(false)
        }

        // chat:online chega depois do join: é o sinal de que entrei na sala
        const handleOnline = (payload: ChatOnlinePayload) => {
            if (payload.groupId !== groupId) return
            setOnline(payload.users)
            setIsJoined(true)
            setHasLeft(false)
        }

        // Saí do grupo em outra aba, ou ele foi excluído: o servidor já me tirou da sala
        const handleLeft = (payload: ChatLeftPayload) => {
            if (payload.groupId !== groupId) return
            setIsJoined(false)
            setHasLeft(true)
            setOnline([])
            setTyping({})
        }

        const handleMessage = (payload: ChatMessagePayload) => {
            if (payload.groupId !== groupId) return
            setLines(current => mergeLines(current, [lineFromPayload(payload)]))
            setTyping(current => Object.fromEntries(Object.entries(current).filter(([userId]) => userId !== payload.userId)))
        }

        const handleTyping = (payload: ChatTypingPayload) => {
            if (payload.groupId !== groupId || payload.userId === meId) return
            setTyping(current => ({ ...current, [payload.userId]: { username: payload.username, until: Date.now() + TYPING_SHOW_MS } }))
        }

        const handleError = ({ message }: ChatErrorPayload) => setError(message)

        const handleConnectError = () => setError("Sem conexão com o chat. Tentando de novo...")

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleConnectError)
        socket.on("chat:online", handleOnline)
        socket.on("chat:message", handleMessage)
        socket.on("chat:typing", handleTyping)
        socket.on("chat:left", handleLeft)
        socket.on("chat:error", handleError)

        // Limpeza: tira os ouvintes e desconecta (o servidor tira a presença e avisa a sala)
        return () => {
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("connect_error", handleConnectError)
            socket.off("chat:online", handleOnline)
            socket.off("chat:message", handleMessage)
            socket.off("chat:typing", handleTyping)
            socket.off("chat:left", handleLeft)
            socket.off("chat:error", handleError)
            socket.disconnect()
            socketRef.current = null
        }
    }, [group.id, meId])

    // "Digitando..." some sozinho: o timer acorda quando o aviso mais próximo vence
    useEffect(() => {
        const entries = Object.values(typing)

        if (entries.length === 0) return

        const nextExpiry = Math.min(...entries.map(entry => entry.until))
        const timer = setTimeout(() => {
            const now = Date.now()
            setTyping(current => Object.fromEntries(Object.entries(current).filter(([, entry]) => entry.until > now)))
        }, Math.max(0, nextExpiry - Date.now()) + 50)

        return () => clearTimeout(timer)
    }, [typing])

    // Mensagem nova: rola a lista até o fim
    useEffect(() => {
        const list = listRef.current

        if (!list) return

        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [lines.length])

    function handleChange(value: string) {
        setText(value)

        // Avisa que estou digitando no máximo a cada 2 s (não a cada tecla)
        const now = Date.now()
        if (value.trim() === "" || now - lastTypingRef.current < TYPING_EMIT_MS) return

        lastTypingRef.current = now
        socketRef.current?.emit("chat:typing", { groupId: group.id })
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const trimmed = text.trim()

        if (trimmed === "" || !isJoined) return

        // Só o grupo e o texto: quem mandou e a hora, o servidor carimba
        socketRef.current?.emit("chat:message", { groupId: group.id, text: trimmed })
        setText("")
        lastTypingRef.current = 0
        inputRef.current?.focus()
    }

    const typingNames = Object.values(typing).map(entry => entry.username)
    const status = isJoined ? "conectado" : hasLeft ? "fora do grupo" : isConnected ? "entrando..." : "desconectado"
    const placeholder = isJoined ? "Escreva uma mensagem..." : hasLeft ? "Você não participa mais deste grupo" : "Conectando..."

    return (
        <section className="card chat-room" aria-label={`Chat do grupo ${group.name}`}>
            <header className="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="lh-sm">
                    <h2 className="h6 mb-0">{group.name}</h2>
                    <small className="text-body-secondary">{group.members_count} {group.members_count === 1 ? "membro" : "membros"}</small>
                </div>
                <span className={`badge rounded-pill ${isJoined ? "text-bg-success" : "text-bg-secondary"}`}>
                    <i className="fa-solid fa-circle me-1 chat-status-dot" aria-hidden="true"></i>{status}
                </span>
            </header>

            <div className="chat-online px-3 py-2 border-bottom small" aria-live="polite">
                <span className="text-body-secondary me-2">Online agora ({online.length}):</span>
                {online.map(user => (
                    <span key={user.id} className="chat-online-user" title={user.profile_name}>
                        @{user.username}{user.id === meId && " (você)"}
                    </span>
                ))}
            </div>

            <div ref={listRef} className="chat-messages" role="log" aria-live="polite" aria-label="Mensagens">
                {isLoadingHistory && <Loading label="Carregando as mensagens..." />}

                {!isLoadingHistory && lines.length === 0 && (
                    <p className="text-center text-body-secondary small my-auto">Nenhuma mensagem ainda. Diga oi!</p>
                )}

                {lines.map(line => {
                    const isMine = line.userId === meId

                    return (
                        <div key={line.key} className={`chat-line ${isMine ? "is-mine" : ""}`}>
                            {!isMine && <span className="chat-author">@{line.username}</span>}
                            <div className="chat-bubble">{line.text}</div>
                            <time className="chat-time" dateTime={new Date(line.sentAt).toISOString()}>{formatTime(line.sentAt)}</time>
                        </div>
                    )
                })}
            </div>

            <div className="chat-typing px-3 small text-body-secondary" aria-live="polite">{typingText(typingNames)}</div>

            {hasLeft && <div className="px-3"><Alert variant="info" message="Você não participa mais deste grupo: as mensagens novas não chegam aqui." /></div>}
            {error !== "" && <div className="px-3"><Alert variant="danger" message={error} onClose={() => setError("")} /></div>}

            <form className="card-footer bg-transparent d-flex gap-2" onSubmit={handleSubmit}>
                <label className="visually-hidden" htmlFor="chat-input">Mensagem</label>
                <input
                    ref={inputRef}
                    id="chat-input"
                    className="form-control"
                    placeholder={placeholder}
                    autoComplete="off"
                    maxLength={MAX_MESSAGE}
                    value={text}
                    disabled={!isJoined}
                    onChange={event => handleChange(event.target.value)}
                />
                <button type="submit" className="btn btn-primary px-3" disabled={!isJoined || text.trim() === ""}>
                    <i className="fa-solid fa-paper-plane" aria-hidden="true"></i><span className="ms-2 d-none d-sm-inline">Enviar</span>
                </button>
            </form>
        </section>
    )
}
