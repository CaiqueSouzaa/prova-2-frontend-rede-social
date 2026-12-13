import type { Notification, NotificationType } from "../types/api"

// Record com a união inteira: um tipo novo de notificação sem texto aqui não compila
const TEXTS: Record<NotificationType, string> = {
    post_like: "curtiu seu post",
    post_comment: "comentou no seu post",
    new_follower: "começou a seguir você",
    follow_request: "pediu para seguir você",
    follow_accepted: "aceitou seu pedido para seguir",
    friend_request: "pediu sua amizade",
    friend_accepted: "aceitou seu pedido de amizade",
}

const ICONS: Record<NotificationType, string> = {
    post_like: "fa-heart",
    post_comment: "fa-comment",
    new_follower: "fa-user-plus",
    follow_request: "fa-user-clock",
    follow_accepted: "fa-user-check",
    friend_request: "fa-handshake",
    friend_accepted: "fa-user-group",
}

export const notificationText = ({ type }: Notification): string => TEXTS[type]

export const notificationIcon = ({ type }: Notification): string => ICONS[type]

/** Para onde a notificação leva: curtida e comentário são nos meus posts; o resto, no perfil de quem causou */
export const notificationLink = (notification: Notification): string =>
    notification.post_id === null ? `/profile?u=${encodeURIComponent(notification.actor.username)}` : "/my-posts"
