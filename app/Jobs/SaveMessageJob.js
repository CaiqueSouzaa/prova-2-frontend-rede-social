import { createJob } from '../../utils/job.js'
import MessageService from '../Services/MessageService.js'

/**
 * Fila save-message. Despachado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * pelo exchange e entrega este job a um worker, que grava no Postgres fora do túnel.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { groupId, userId, text, sentAt } = payload

        const message = await MessageService.create({ groupId, userId, text, sentAt })

        console.log(`Mensagem ${message.id} do grupo ${groupId} salva no Postgres`)
    }
})
