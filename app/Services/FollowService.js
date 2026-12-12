import FollowModel from '../Models/FollowModel.js'
import UserModel, { USER_PUBLIC_ATTRIBUTES } from '../Models/UserModel.js'
import SendNotificationJob from '../Jobs/SendNotificationJob.js'
import NotificationService from './NotificationService.js'
import { serviceError } from '../../utils/serviceError.js'

/**
 * Seguir: perfil público vale na hora ("accepted", notifica new_follower); perfil privado vira pedido
 * ("pending", notifica follow_request) até o dono aceitar (follow_accepted) ou recusar (apaga, sem aviso).
 */
const NOTIFICATION_QUEUE = 'notification'

async function notify(type, recipientId, actorId) {
    return SendNotificationJob.dispatch(NOTIFICATION_QUEUE, { type, recipientId, actorId })
}

async function findTarget(userId, username) {
    const target = await UserModel.findOne({ where: { username: String(username ?? '') }, attributes: ['id', 'is_private'] })

    if (!target) {
        throw serviceError(404, 'Usuário não encontrado.')
    }

    if (target.id === userId) {
        throw serviceError(400, 'Você não pode seguir a si mesmo.')
    }

    return target
}

/** POST /me/following: se já segue ou já pediu, devolve a situação atual */
async function follow(userId, username) {
    const target = await findTarget(userId, username)
    const existing = await FollowModel.findOne({ where: { follower_id: userId, followed_id: target.id } })

    if (existing) {
        return existing
    }

    const status = target.is_private ? 'pending' : 'accepted'
    const created = await FollowModel.create({ follower_id: userId, followed_id: target.id, status })

    await notify((status === 'pending') ? 'follow_request' : 'new_follower', target.id, userId)

    return created
}

/** DELETE /me/following/:id: deixa de seguir (aceito) ou cancela o pedido (pendente), sem notificação */
async function unfollow(userId, followId) {
    const relation = await FollowModel.findOne({ where: { id: followId, follower_id: userId } })

    if (!relation) {
        throw serviceError(404, 'Relação não encontrada.')
    }

    const isPending = relation.status === 'pending'

    await relation.destroy()

    // Cancelar o pedido apaga a notificação que o dono do perfil recebeu
    if (isPending) {
        await NotificationService.removeFor({ type: 'follow_request', recipientId: relation.followed_id, actorId: userId })
    }
}

/** GET /me/follow-requests: os pedidos pendentes que eu recebi */
async function listRequests(userId) {
    return FollowModel.findAll({
        where: { followed_id: userId, status: 'pending' },
        include: [{ model: UserModel, as: 'follower', attributes: USER_PUBLIC_ATTRIBUTES }],
        order: [['created_at', 'DESC']]
    })
}

async function findRequest(userId, followId) {
    const request = await FollowModel.findOne({ where: { id: followId, followed_id: userId, status: 'pending' } })

    if (!request) {
        throw serviceError(404, 'Pedido não encontrado.')
    }

    return request
}

/** POST /me/follow-requests/:id/accept */
async function accept(userId, followId) {
    const request = await findRequest(userId, followId)

    request.status = 'accepted'
    await request.save()
    await notify('follow_accepted', request.follower_id, userId)

    return request
}

/** POST /me/follow-requests/:id/reject: o pedido é apagado, sem aviso; quem pediu pode pedir de novo */
async function reject(userId, followId) {
    const request = await findRequest(userId, followId)

    await request.destroy()
}

/** Perfil privado que vira público: todo pedido pendente vira seguidor na hora, e cada pessoa é avisada */
async function acceptAllPending(userId) {
    const pending = await FollowModel.findAll({ where: { followed_id: userId, status: 'pending' } })

    if (pending.length === 0) {
        return 0
    }

    await FollowModel.update({ status: 'accepted' }, { where: { followed_id: userId, status: 'pending' } })
    await Promise.all(pending.map((request) => notify('follow_accepted', request.follower_id, userId)))

    return pending.length
}

async function isAcceptedFollower(viewerId, ownerId) {
    const total = await FollowModel.count({ where: { follower_id: viewerId, followed_id: ownerId, status: 'accepted' } })

    return total > 0
}

/** A relação de quem vê com o dono do perfil: o id serve para cancelar ou deixar de seguir */
async function relation(viewerId, ownerId) {
    const found = await FollowModel.findOne({
        where: { follower_id: viewerId, followed_id: ownerId },
        attributes: ['id', 'status']
    })

    return found ? { id: found.id, status: found.status } : null
}

async function counts(userId) {
    const [followers, following] = await Promise.all([
        FollowModel.count({ where: { followed_id: userId, status: 'accepted' } }),
        FollowModel.count({ where: { follower_id: userId, status: 'accepted' } })
    ])

    return { followers, following }
}

export default {
    follow,
    unfollow,
    listRequests,
    accept,
    reject,
    acceptAllPending,
    isAcceptedFollower,
    relation,
    counts
}
