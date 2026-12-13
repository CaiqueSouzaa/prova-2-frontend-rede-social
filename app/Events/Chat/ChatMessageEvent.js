import { createEvent } from '../../../utils/event.js'
import { isUuid } from '../../../utils/uuid.js'
import GroupService from '../../Services/GroupService.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'

const MAX_LENGTH = 1000

/**
 * Chat: o client emite chat:message { groupId, text } pelo túnel.
 * O Event NÃO entrega nada na tela e NÃO grava no banco: publica no exchange (todos da sala veem na hora,
 * em qualquer servidor websocket) e despacha o SaveMessageJob na fila save-message; quem grava é o worker.
 */
export default createEvent({
    name: 'chat:message',
    handle: async (payload, { socket, notify }) => {
        const groupId = payload?.groupId
        const text = String(payload?.text ?? '').trim().slice(0, MAX_LENGTH)
        const userId = socket.data.userId
        const room = `group:${groupId}`

        if (!isUuid(groupId) || !text) {
            return
        }

        // Precisa ter entrado na sala (chat:join) e continuar no grupo (pode ter saído pela tela de grupos)
        const isMember = socket.rooms.has(room) && await GroupService.isMember(userId, groupId)

        if (!isMember) {
            await notify('chat:error', { room: `user:${userId}`, message: 'Você não participa deste grupo.' })
            return
        }

        const sentAt = Date.now()

        await notify('chat:message', { room, groupId, userId, username: socket.data.username, text, sentAt })

        await SaveMessageJob.dispatch('save-message', { groupId, userId, text, sentAt })
    }
})
