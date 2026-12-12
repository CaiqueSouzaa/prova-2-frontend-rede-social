import { createJob } from '../../utils/job.js'
import NotificationService from '../Services/NotificationService.js'

/**
 * Fila notification. Despachado ao seguir, pedir e aceitar amizade, aceitar pedido para seguir,
 * curtir e comentar: a API responde na hora, e o worker grava a notificação e a publica no exchange,
 * de onde cada websocket entrega à sala user:<id> de quem recebe.
 */
export default createJob({
    name: 'SendNotificationJob',
    handle: async (payload) => {
        const { type, recipientId, actorId, postId } = payload

        const notification = await NotificationService.create({ type, recipientId, actorId, postId })

        if (!notification) {
            console.log(`Notificação ${type} ignorada: quem causou é quem receberia`)
            return
        }

        console.log(`Notificação ${type} ${notification.id} gravada e publicada para user:${recipientId}`)
    }
})
