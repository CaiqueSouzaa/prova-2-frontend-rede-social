import { Op } from 'sequelize'
import FriendshipModel from '../Models/FriendshipModel.js'
import UserModel, { USER_PUBLIC_ATTRIBUTES } from '../Models/UserModel.js'
import SendNotificationJob from '../Jobs/SendNotificationJob.js'
import NotificationService from './NotificationService.js'
import { serviceError } from '../../utils/serviceError.js'

/**
 * Amizade: pedido ("pending", notifica friend_request) e aceite ("accepted", notifica friend_accepted).
 * Um único registro por par, em qualquer sentido; ninguém pede amizade a si mesmo.
 */
const NOTIFICATION_QUEUE = 'notification'

async function notify(type, recipientId, actorId) {
    return SendNotificationJob.dispatch(NOTIFICATION_QUEUE, { type, recipientId, actorId })
}

function betweenWhere(firstId, secondId) {
    return {
        [Op.or]: [
            { requester_id: firstId, addressee_id: secondId },
            { requester_id: secondId, addressee_id: firstId }
        ]
    }
}

async function findBetween(firstId, secondId) {
    return FriendshipModel.findOne({ where: betweenWhere(firstId, secondId) })
}

/** POST /me/friend-requests */
async function request(userId, username) {
    const target = await UserModel.findOne({ where: { username: String(username ?? '') }, attributes: ['id'] })

    if (!target) {
        throw serviceError(404, 'Usuário não encontrado.')
    }

    if (target.id === userId) {
        throw serviceError(400, 'Você não pode pedir amizade a si mesmo.')
    }

    if (await findBetween(userId, target.id)) {
        throw serviceError(409, 'Já existe uma amizade ou um pedido de amizade entre vocês.')
    }

    const created = await FriendshipModel.create({ requester_id: userId, addressee_id: target.id, status: 'pending' })

    await notify('friend_request', target.id, userId)

    return created
}

/** GET /me/friend-requests: os pedidos pendentes que eu recebi */
async function listRequests(userId) {
    return FriendshipModel.findAll({
        where: { addressee_id: userId, status: 'pending' },
        include: [{ model: UserModel, as: 'requester', attributes: USER_PUBLIC_ATTRIBUTES }],
        order: [['created_at', 'DESC']]
    })
}

async function findRequest(userId, friendshipId) {
    const found = await FriendshipModel.findOne({ where: { id: friendshipId, addressee_id: userId, status: 'pending' } })

    if (!found) {
        throw serviceError(404, 'Pedido não encontrado.')
    }

    return found
}

/** POST /me/friend-requests/:id/accept */
async function accept(userId, friendshipId) {
    const found = await findRequest(userId, friendshipId)

    found.status = 'accepted'
    await found.save()
    await notify('friend_accepted', found.requester_id, userId)

    return found
}

/** POST /me/friend-requests/:id/reject: o pedido é apagado, sem aviso */
async function reject(userId, friendshipId) {
    const found = await findRequest(userId, friendshipId)

    await found.destroy()
}

/** DELETE /me/friendships/:id: desfaz a amizade ou cancela o pedido que eu enviei, sem notificação */
async function remove(userId, friendshipId) {
    const found = await FriendshipModel.findOne({
        where: { id: friendshipId, [Op.or]: [{ requester_id: userId }, { addressee_id: userId }] }
    })

    if (!found) {
        throw serviceError(404, 'Amizade não encontrada.')
    }

    const isCancelingMyRequest = found.status === 'pending' && found.requester_id === userId

    await found.destroy()

    // Cancelar o pedido apaga a notificação que a outra pessoa recebeu
    if (isCancelingMyRequest) {
        await NotificationService.removeFor({ type: 'friend_request', recipientId: found.addressee_id, actorId: userId })
    }
}

async function areFriends(firstId, secondId) {
    const total = await FriendshipModel.count({ where: { ...betweenWhere(firstId, secondId), status: 'accepted' } })

    return total > 0
}

/** A relação de quem vê com o dono do perfil: o id serve para cancelar, aceitar, recusar ou desfazer */
async function relation(viewerId, ownerId) {
    const found = await findBetween(viewerId, ownerId)

    if (!found) {
        return null
    }

    return { id: found.id, status: found.status, is_requester: found.requester_id === viewerId }
}

async function countFriends(userId) {
    return FriendshipModel.count({
        where: { status: 'accepted', [Op.or]: [{ requester_id: userId }, { addressee_id: userId }] }
    })
}

export default {
    request,
    listRequests,
    accept,
    reject,
    remove,
    areFriends,
    relation,
    countFriends
}
