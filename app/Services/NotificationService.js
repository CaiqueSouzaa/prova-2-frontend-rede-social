import rabbit from '../../database/connections/rabbit.js'
import NotificationModel from '../Models/NotificationModel.js'
import UserModel from '../Models/UserModel.js'
import { serviceError } from '../../utils/serviceError.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Notificações: o SendNotificationJob (worker notification) grava e publica no exchange;
 * cada servidor websocket entrega à sala user:<id> de quem recebe. Quem está desconectado
 * vê depois em GET /me/notifications.
 */

// O mesmo exchange que o _websocket.js assina (--exchange notifications)
const EXCHANGE = 'notifications'

const ACTOR_INCLUDE = { model: UserModel, as: 'actor', attributes: ['id', 'username', 'profile_name', 'picture'] }

/** Chamado pelo worker: ninguém é notificado pelo que fez a si mesmo */
async function create({ type, recipientId, actorId, postId = null }) {
    if (recipientId === actorId) {
        return null
    }

    const created = await NotificationModel.create({ user_id: recipientId, actor_id: actorId, type: type, post_id: postId })
    const notification = await NotificationModel.findByPk(created.id, { include: [ACTOR_INCLUDE] })

    await rabbit.notify(EXCHANGE, 'notification:new', {
        room: `user:${recipientId}`,
        notification: notification.toJSON()
    })

    return notification
}

/** GET /me/notifications: das mais novas para as mais antigas */
async function list(userId, { page, limit, offset }) {
    const { rows, count } = await NotificationModel.findAndCountAll({
        where: { user_id: userId },
        include: [ACTOR_INCLUDE],
        order: [['created_at', 'DESC'], ['id', 'ASC']],
        limit: limit,
        offset: offset,
        distinct: true
    })

    return toPaginated({ page, limit, total: count, data: rows })
}

/** GET /me/notifications/unread-count */
async function unreadCount(userId) {
    const count = await NotificationModel.count({ where: { user_id: userId, read_at: null } })

    return { count }
}

/** PUT /me/notifications/:id/read: só as minhas */
async function markRead(userId, notificationId) {
    const notification = await NotificationModel.findOne({
        where: { id: notificationId, user_id: userId },
        include: [ACTOR_INCLUDE]
    })

    if (!notification) {
        throw serviceError(404, 'Notificação não encontrada.')
    }

    if (!notification.read_at) {
        notification.read_at = new Date()
        await notification.save()
    }

    return notification
}

/** Descurtir e cancelar um pedido apagam a notificação correspondente */
async function removeFor({ type, recipientId, actorId, postId = null }) {
    const where = { type: type, user_id: recipientId, actor_id: actorId }

    if (postId) {
        where.post_id = postId
    }

    return NotificationModel.destroy({ where })
}

export default {
    EXCHANGE,
    create,
    list,
    unreadCount,
    markRead,
    removeFor
}
