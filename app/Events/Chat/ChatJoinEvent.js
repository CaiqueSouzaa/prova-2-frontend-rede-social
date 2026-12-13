import { createEvent } from '../../../utils/event.js'
import { isUuid } from '../../../utils/uuid.js'
import GroupService from '../../Services/GroupService.js'
import PresenceService from '../../Services/PresenceService.js'
import UserService from '../../Services/UserService.js'

/**
 * Chat: o client pede para entrar na sala de um grupo (chat:join { groupId }).
 * Só entra quem tem a relação N×N com o grupo, conferida pelo Service, nunca pelo que o cliente afirma:
 * quem é vem do token (socket.data.userId). A presença fica no Redis e a lista de quem está online
 * vai pelo exchange (chat:online), então chega a quem está em qualquer servidor websocket.
 */
export default createEvent({
    name: 'chat:join',
    handle: async (payload, { socket, notify }) => {
        const groupId = payload?.groupId
        const userId = socket.data.userId
        const ownRoom = `user:${userId}`

        if (!isUuid(groupId)) {
            await notify('chat:error', { room: ownRoom, message: 'Grupo inválido.' })
            return
        }

        if (!(await GroupService.isMember(userId, groupId))) {
            await notify('chat:error', { room: ownRoom, message: 'Você não participa deste grupo.' })
            return
        }

        const user = await UserService.findMe(userId)
        const room = `group:${groupId}`

        socket.data.username = user.username
        socket.join(room)

        await PresenceService.join(groupId, socket.id, user)
        await notify('chat:online', { room, groupId, users: await PresenceService.online(groupId) })

        // Saiu da tela ou fechou a aba: tira a presença e avisa a sala de novo
        socket.once('disconnect', async () => {
            try {
                await PresenceService.leave(groupId, socket.id)
                await notify('chat:online', { room, groupId, users: await PresenceService.online(groupId) })
            } catch (error) {
                console.error('Erro ao tirar a presença do chat:', error)
            }
        })
    }
})
