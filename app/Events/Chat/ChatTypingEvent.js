import { createEvent } from '../../../utils/event.js'
import { isUuid } from '../../../utils/uuid.js'

/**
 * Chat: efêmero, não grava nada; só avisa a sala que alguém está digitando (chat:typing { groupId }).
 * Quem digita vem do token, não do payload, e só quem entrou na sala (chat:join) pode avisar.
 */
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, { socket, notify }) => {
        const groupId = payload?.groupId
        const room = `group:${groupId}`

        if (!isUuid(groupId) || !socket.rooms.has(room)) {
            return
        }

        await notify('chat:typing', { room, groupId, userId: socket.data.userId, username: socket.data.username })
    }
})
