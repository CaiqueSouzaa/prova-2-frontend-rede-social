import MessageModel from '../Models/MessageModel.js'
import UserModel from '../Models/UserModel.js'
import GroupService from './GroupService.js'
import { serviceError } from '../../utils/serviceError.js'

/**
 * Mensagens do chat: o SaveMessageJob grava (o websocket só distribui), e a API e a Tool do MCP leem.
 */
const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100

const AUTHOR_INCLUDE = { model: UserModel, as: 'author', attributes: ['id', 'username', 'profile_name'] }

/** Chamado pelo worker save-message: created_at é a hora em que a mensagem foi enviada */
async function create({ groupId, userId, text, sentAt }) {
    return MessageModel.create({
        group_id: groupId,
        user_id: userId,
        text: text,
        created_at: new Date(sentAt)
    })
}

/** As últimas mensagens do grupo, da mais antiga para a mais nova (a ordem da tela do chat) */
async function latest(groupId, limit = DEFAULT_LIMIT) {
    const requested = Number(limit) || DEFAULT_LIMIT
    const size = Math.min(Math.max(requested, 1), MAX_LIMIT)

    const messages = await MessageModel.findAll({
        where: { group_id: groupId },
        include: [AUTHOR_INCLUDE],
        order: [['created_at', 'DESC'], ['id', 'DESC']],
        limit: size
    })

    return messages.reverse()
}

/** GET /groups/:id/messages: só quem participa do grupo lê o histórico */
async function latestForMember(userId, groupId, limit) {
    if (!(await GroupService.isMember(userId, groupId))) {
        throw serviceError(403, 'Só quem participa do grupo vê as mensagens.')
    }

    return latest(groupId, limit)
}

export default {
    create,
    latest,
    latestForMember
}
