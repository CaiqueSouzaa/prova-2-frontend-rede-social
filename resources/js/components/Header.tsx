import { useEffect, useState } from "react"
import type { Me, Notification, UnreadCount } from "../types/api"
import type { NotificationPayload } from "../types/chat"
import { useAxios } from "../hooks/useAxios"
import { useSocket } from "../hooks/useSocket"
import { clearAuthCookie } from "../utils/authCookie"
import { closeSocket } from "../utils/socket"
import { notificationIcon, notificationLink, notificationText } from "../utils/notificationText"
import { Avatar } from "./Avatar"

export type PageKey = "my-posts" | "users" | "search" | "notifications" | "groups" | "my-groups" | "chat" | "profile" | "me" | "picture"

type HeaderProps = {
    active: PageKey
    unreadCount?: number
}

type NavLink = {
    key: PageKey
    href: string
    label: string
    icon: string
}

const TOAST_MS = 5000

/** Evento da janela que as telas de perfil e de foto disparam depois de salvar */
export const ME_UPDATED_EVENT = "me:updated"

export const notifyMeUpdated = (): void => {
    window.dispatchEvent(new Event(ME_UPDATED_EVENT))
}

// O menu comum a todas as páginas (menos login e cadastro), com o contador de não lidas e o botão de sair
export function Header({ active, unreadCount }: HeaderProps) {
    const { data: me, refetch: refetchMe } = useAxios<Me>("/me")
    const { data: unread } = useAxios<UnreadCount>("/me/notifications/unread-count")
    const { socket } = useSocket()
    const [received, setReceived] = useState(0)
    const [toast, setToast] = useState<Notification | null>(null)

    // Notificação em tempo real: o servidor entrega na sala user:<meu id>; soma no contador e mostra um aviso
    useEffect(() => {
        const handleNotification = ({ notification }: NotificationPayload) => {
            setReceived(current => current + 1)
            setToast(notification)
        }

        socket.on("notification:new", handleNotification)

        return () => {
            socket.off("notification:new", handleNotification)
        }
    }, [socket])

    // A tela de perfil ou de foto avisa que meus dados mudaram: o menu busca /me de novo (nome e avatar)
    useEffect(() => {
        window.addEventListener(ME_UPDATED_EVENT, refetchMe)

        return () => window.removeEventListener(ME_UPDATED_EVENT, refetchMe)
    }, [refetchMe])

    // O aviso some sozinho; outra notificação reinicia o tempo
    useEffect(() => {
        if (toast === null) return

        const timer = setTimeout(() => setToast(null), TOAST_MS)

        return () => clearTimeout(timer)
    }, [toast])

    // A tela de notificações controla o próprio número (ela marca como lida); nas outras, o Header soma
    const count = unreadCount ?? (unread?.count ?? 0) + received

    const links: NavLink[] = [
        { key: "my-posts", href: "/my-posts", label: "Meus posts", icon: "fa-house" },
        { key: "users", href: "/users", label: "Pessoas", icon: "fa-users" },
        { key: "search", href: "/search", label: "Buscar pessoas", icon: "fa-magnifying-glass" },
        { key: "notifications", href: "/notifications", label: "Notificações", icon: "fa-bell" },
        { key: "groups", href: "/groups", label: "Grupos", icon: "fa-people-group" },
        { key: "my-groups", href: "/my-groups", label: "Meus grupos", icon: "fa-list-check" },
        { key: "chat", href: "/chat", label: "Chat", icon: "fa-comments" },
        { key: "profile", href: me ? `/profile?u=${encodeURIComponent(me.username)}` : "/me", label: "Meu perfil público", icon: "fa-id-badge" },
        { key: "me", href: "/me", label: "Editar perfil", icon: "fa-user-pen" },
        { key: "picture", href: "/picture", label: "Minha foto", icon: "fa-camera" },
    ]

    // Sair: fecha o túnel do websocket, apaga o cookie (max-age=0) e volta ao login
    function handleLogout() {
        closeSocket()
        clearAuthCookie()
        window.location.href = "/login"
    }

    return (
        <header className="app-header">
            <a className="app-brand" href="/my-posts">
                <span className="app-brand-mark" aria-hidden="true"><i className="fa-solid fa-circle-nodes"></i></span>
                <span className="app-brand-name">Rede Social</span>
            </a>

            <nav className="app-nav" aria-label="Menu principal">
                {links.map(link => {
                    const isActive = link.key === active
                    const isNotifications = link.key === "notifications"

                    return (
                        <a key={link.key} href={link.href} className={isActive ? "app-nav-link active" : "app-nav-link"} aria-current={isActive ? "page" : undefined} title={link.label}>
                            <i className={`fa-solid ${link.icon} fa-fw`} aria-hidden="true"></i>
                            <span className="app-nav-label">{link.label}</span>
                            {isNotifications && count > 0 && (
                                <span className="badge rounded-pill text-bg-danger app-nav-badge" aria-label={`${count} não lidas`}>{count > 99 ? "99+" : count}</span>
                            )}
                        </a>
                    )
                })}
            </nav>

            <div className="app-user">
                {me && <Avatar user={me} size={36} />}
                <div className="app-user-names">
                    <strong className="text-truncate">{me?.profile_name ?? "..."}</strong>
                    <small className="text-body-secondary text-truncate">{me ? `@${me.username}` : ""}</small>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleLogout} title="Sair">
                    <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>
                    <span className="app-nav-label ms-1">Sair</span>
                </button>
            </div>

            {toast && (
                <div className="app-toast toast show" role="status" aria-live="polite">
                    <div className="toast-body d-flex align-items-center gap-3">
                        <Avatar user={toast.actor} size={36} />
                        <a className="flex-grow-1 text-reset text-decoration-none" href={notificationLink(toast)}>
                            <i className={`fa-solid ${notificationIcon(toast)} text-primary me-1`} aria-hidden="true"></i>
                            <strong>@{toast.actor.username}</strong> {notificationText(toast)}
                        </a>
                        <button type="button" className="btn-close" aria-label="Fechar" onClick={() => setToast(null)}></button>
                    </div>
                </div>
            )}
        </header>
    )
}
