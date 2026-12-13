import { useEffect, useState } from "react"
import { isCancel } from "axios"
import type { FollowRequest, FriendRequest, Notification } from "../types/api"
import type { NotificationPayload } from "../types/chat"
import { notificationListApi } from "../api/notificationListApi"
import { notificationReadApi } from "../api/notificationReadApi"
import { notificationUnreadApi } from "../api/notificationUnreadApi"
import { followRequestListApi } from "../api/followRequestListApi"
import { followRequestAcceptApi } from "../api/followRequestAcceptApi"
import { followRequestRejectApi } from "../api/followRequestRejectApi"
import { friendRequestListApi } from "../api/friendRequestListApi"
import { friendRequestAcceptApi } from "../api/friendRequestAcceptApi"
import { friendRequestRejectApi } from "../api/friendRequestRejectApi"
import { usePaginated } from "../hooks/usePaginated"
import { useSocket } from "../hooks/useSocket"
import { getErrorMessage } from "../utils/getErrorMessage"
import { timeAgo } from "../utils/formatDate"
import { notificationIcon, notificationLink, notificationText } from "../utils/notificationText"
import { Page } from "./Page"
import { Avatar } from "./Avatar"
import { Paginator } from "./Paginator"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

type Requests = {
    follow: FollowRequest[]
    friend: FriendRequest[]
}

// Os pedidos chegam por notificação: quando um desses tipos chega ao vivo, a lista de pedidos é buscada de novo
const REQUEST_TYPES: Notification["type"][] = ["follow_request", "friend_request"]

// V10 · Notificações: tempo real pelo websocket, marcar como lida e responder aos pedidos de seguir e de amizade
export function NotificationsApp() {
    const notifications = usePaginated<Notification>((pagination, signal) => notificationListApi(pagination, signal))
    const { socket, isConnected } = useSocket()
    const [requests, setRequests] = useState<Requests | null>(null)
    const [unread, setUnread] = useState(0)
    const [isLoadingRequests, setIsLoadingRequests] = useState(true)
    const [requestsAttempt, setRequestsAttempt] = useState(0)
    const [busyId, setBusyId] = useState<string | null>(null)
    const [newOnOtherPage, setNewOnOtherPage] = useState(0)
    const [error, setError] = useState("")
    const { setItems, goTo, refetch } = notifications
    const pageNumber = notifications.page?.page ?? 1

    // Os pedidos de seguir, os de amizade e o contador são independentes: saem juntos (Promise.all)
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            setIsLoadingRequests(true)

            try {
                const [follow, friend, count] = await Promise.all([
                    followRequestListApi(controller.signal),
                    friendRequestListApi(controller.signal),
                    notificationUnreadApi(controller.signal),
                ])
                setRequests({ follow, friend })
                setUnread(count.count)
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar os pedidos"))
            }

            setIsLoadingRequests(false)
        }

        load()

        return () => controller.abort()
    }, [requestsAttempt])

    // Tempo real: na página 1 a notificação entra no topo; nas outras, um aviso leva de volta ao topo
    useEffect(() => {
        const handleNotification = ({ notification }: NotificationPayload) => {
            setUnread(current => current + 1)

            if (REQUEST_TYPES.includes(notification.type)) {
                setRequestsAttempt(current => current + 1)
            }

            if (pageNumber !== 1) {
                setNewOnOtherPage(current => current + 1)
                return
            }

            setItems(items => [notification, ...items.filter(item => item.id !== notification.id)])
        }

        socket.on("notification:new", handleNotification)

        return () => {
            socket.off("notification:new", handleNotification)
        }
    }, [socket, pageNumber, setItems])

    async function markAsRead(notification: Notification) {
        if (notification.read_at !== null) return

        const updated = await notificationReadApi(notification.id)
        setItems(items => items.map(item => item.id === notification.id ? { ...item, read_at: updated.read_at } : item))
        setUnread(current => Math.max(0, current - 1))
    }

    async function handleRead(notification: Notification) {
        setError("")

        try {
            await markAsRead(notification)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível marcar como lida"))
        }
    }

    // Marcar todas as desta página: uma chamada por notificação, todas juntas
    async function handleReadPage() {
        setError("")

        try {
            await Promise.all(notifications.items.filter(item => item.read_at === null).map(markAsRead))
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível marcar todas como lidas"))
        }
    }

    async function answer(id: string, action: () => Promise<unknown>, list: keyof Requests) {
        setBusyId(id)
        setError("")

        try {
            await action()
            setRequests(current => current ? { ...current, [list]: current[list].filter(request => request.id !== id) } : current)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível responder ao pedido"))
        }

        setBusyId(null)
    }

    function handleBackToTop() {
        setNewOnOtherPage(0)
        goTo(1)
        refetch()
    }

    const pendingCount = (requests?.follow.length ?? 0) + (requests?.friend.length ?? 0)
    const hasUnreadOnPage = notifications.items.some(item => item.read_at === null)

    const actions = (
        <span className={`badge rounded-pill ${isConnected ? "text-bg-success" : "text-bg-secondary"}`} title="Conexão em tempo real">
            <i className="fa-solid fa-circle me-1 chat-status-dot" aria-hidden="true"></i>{isConnected ? "ao vivo" : "desconectado"}
        </span>
    )

    return (
        <Page active="notifications" title="Notificações" subtitle={unread > 0 ? `${unread} não ${unread === 1 ? "lida" : "lidas"}` : "Tudo lido"} unreadCount={unread} actions={actions}>
            {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}

            <section className="mb-4" aria-labelledby="requests-title">
                <h2 id="requests-title" className="h6 mb-2">Pedidos {pendingCount > 0 && <span className="badge rounded-pill text-bg-dark ms-1">{pendingCount}</span>}</h2>

                {isLoadingRequests && requests === null && <Loading label="Carregando os pedidos..." />}

                {requests && pendingCount === 0 && <p className="small text-body-secondary mb-0">Nenhum pedido esperando resposta.</p>}

                {requests && pendingCount > 0 && (
                    <ul className="list-group">
                        {requests.follow.map(request => (
                            <li key={request.id} className="list-group-item d-flex flex-wrap align-items-center gap-3">
                                <Avatar user={request.follower} size={40} />
                                <span className="flex-grow-1 small">
                                    <a href={`/profile?u=${encodeURIComponent(request.follower.username)}`}><strong>@{request.follower.username}</strong></a> pediu para seguir você
                                    <span className="d-block text-body-secondary">{timeAgo(request.created_at)}</span>
                                </span>
                                <div className="d-flex gap-2">
                                    <button type="button" className="btn btn-primary btn-sm" disabled={busyId === request.id} onClick={() => answer(request.id, () => followRequestAcceptApi(request.id), "follow")}>Aceitar</button>
                                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busyId === request.id} onClick={() => answer(request.id, () => followRequestRejectApi(request.id), "follow")}>Recusar</button>
                                </div>
                            </li>
                        ))}
                        {requests.friend.map(request => (
                            <li key={request.id} className="list-group-item d-flex flex-wrap align-items-center gap-3">
                                <Avatar user={request.requester} size={40} />
                                <span className="flex-grow-1 small">
                                    <a href={`/profile?u=${encodeURIComponent(request.requester.username)}`}><strong>@{request.requester.username}</strong></a> pediu sua amizade
                                    <span className="d-block text-body-secondary">{timeAgo(request.created_at)}</span>
                                </span>
                                <div className="d-flex gap-2">
                                    <button type="button" className="btn btn-primary btn-sm" disabled={busyId === request.id} onClick={() => answer(request.id, () => friendRequestAcceptApi(request.id), "friend")}>Aceitar</button>
                                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busyId === request.id} onClick={() => answer(request.id, () => friendRequestRejectApi(request.id), "friend")}>Recusar</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section aria-labelledby="notifications-title">
                <div className="d-flex justify-content-between align-items-center mb-2">
                    <h2 id="notifications-title" className="h6 mb-0">Todas</h2>
                    {hasUnreadOnPage && <button type="button" className="btn btn-link btn-sm p-0" onClick={handleReadPage}>Marcar as desta página como lidas</button>}
                </div>

                {newOnOtherPage > 0 && (
                    <button type="button" className="btn btn-outline-primary btn-sm w-100 mb-2" onClick={handleBackToTop}>
                        {newOnOtherPage} {newOnOtherPage === 1 ? "notificação nova" : "notificações novas"}. Voltar ao topo
                    </button>
                )}

                {notifications.isLoading && notifications.page === null && <Loading label="Carregando as notificações..." />}
                {notifications.error !== "" && <Alert variant="danger" message={notifications.error} />}

                {notifications.page && notifications.items.length === 0 && (
                    <div className="card card-body text-center text-body-secondary py-5">
                        <i className="fa-regular fa-bell fa-2x align-self-center mb-2" aria-hidden="true"></i>
                        <p className="mb-0">Nada por aqui ainda. Curtidas, comentários e pedidos aparecem aqui na hora.</p>
                    </div>
                )}

                {notifications.items.length > 0 && (
                    <ul className="list-group">
                        {notifications.items.map(notification => {
                            const isUnread = notification.read_at === null

                            return (
                                <li key={notification.id} className={`list-group-item d-flex align-items-center gap-3 notification-item ${isUnread ? "is-unread" : ""}`}>
                                    <Avatar user={notification.actor} size={40} />
                                    <a className="flex-grow-1 text-reset text-decoration-none small" href={notificationLink(notification)} onClick={() => handleRead(notification)}>
                                        <i className={`fa-solid ${notificationIcon(notification)} notification-icon me-2`} aria-hidden="true"></i>
                                        <strong>@{notification.actor.username}</strong> {notificationText(notification)}
                                        <span className="d-block text-body-secondary">{timeAgo(notification.created_at)}</span>
                                    </a>
                                    {isUnread && (
                                        <button type="button" className="btn btn-light btn-sm text-nowrap" onClick={() => handleRead(notification)}>
                                            <span className="notification-dot" aria-hidden="true"></span>Marcar como lida
                                        </button>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                )}

                {notifications.page && <Paginator page={notifications.page} lastPage={notifications.lastPage} isLoading={notifications.isLoading} onPage={target => { setNewOnOtherPage(0); goTo(target) }} />}
            </section>
        </Page>
    )
}
