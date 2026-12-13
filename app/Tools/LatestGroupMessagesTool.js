import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageService from '../Services/MessageService.js'

export default createTool({
    name: 'ultimas_mensagens_do_grupo',
    description:
        'Lê as mensagens mais recentes do chat de UM grupo (autor, texto e horário), da mais antiga para a mais nova. ' +
        'Use quando perguntarem o que foi dito no chat de um grupo, sobre o que o grupo está conversando ou se alguém ' +
        'escreveu algo lá. Precisa do id (UUID) do grupo: se só souber o nome, chame listar_grupos antes. ' +
        'Não use para buscar pessoas nem para listar grupos.',
    input: {
        grupo_id: z.string().uuid().describe('O id (UUID) do grupo, como aparece em listar_grupos.'),
        limite: z.number().int().min(1).max(50).default(20).describe('Quantas mensagens devolver (1 a 50). Padrão: 20.')
    },
    handle: async ({ grupo_id, limite }) => {
        const messages = await MessageService.latest(grupo_id, limite)

        return messages.map((message) => ({
            autor: message.author?.username ?? null,
            texto: message.text,
            enviada_em: message.created_at
        }))
    }
})
