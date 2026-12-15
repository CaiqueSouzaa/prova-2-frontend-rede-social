import rabbit from '../../database/connections/rabbit.js'
import NotificationService from './NotificationService.js'
import PresenceService from './PresenceService.js'

/**
 * Quem deixa de participar de um grupo para de ouvir o chat NA HORA, mesmo com a sala aberta em outra aba.
 * A API não enxerga as conexões: publica no exchange, e cada servidor websocket tira da sala as que são dele
 * (leaveRoom) ou as desconecta (disconnect).
 */
const { EXCHANGE } = NotificationService

/** Saiu do grupo: as conexões da pessoa deixam a sala, e quem ficou vê a lista de online sem ela */
async function removeMember(userId, groupId) {
    const room = `group:${groupId}`

    await PresenceService.leaveUser(groupId, userId)
    await rabbit.notify(EXCHANGE, 'chat:left', { room: `user:${userId}`, leaveRoom: room, groupId })
    await rabbit.notify(EXCHANGE, 'chat:online', { room, groupId, users: await PresenceService.online(groupId) })
}

/** Grupo excluído: todo mundo que está na sala é avisado e sai dela */
async function closeRoom(groupId) {
    const room = `group:${groupId}`

    await PresenceService.clear(groupId)
    await rabbit.notify(EXCHANGE, 'chat:left', { room, leaveRoom: room, groupId })
}

/** Conta excluída: o token continua assinado, então as conexões abertas são fechadas pelo servidor */
async function disconnectUser(userId) {
    await rabbit.notify(EXCHANGE, 'account:deleted', { room: `user:${userId}`, disconnect: true })
}

export default {
    removeMember,
    closeRoom,
    disconnectUser
}
