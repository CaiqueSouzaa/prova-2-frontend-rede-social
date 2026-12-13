import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import GroupService from '../Services/GroupService.js'
import { getPagination } from '../../utils/pagination.js'

export default createTool({
    name: 'listar_grupos',
    description:
        'Lista os grupos da rede social, dos mais novos para os mais antigos: id, nome, descrição, dono e quantos membros têm. ' +
        'Use quando perguntarem quais grupos existem, quem é dono de um grupo, qual grupo tem mais gente ou quando precisar ' +
        'do id de um grupo para ler as mensagens dele com ultimas_mensagens_do_grupo. Só leitura. ' +
        'Não use para procurar pessoas (use buscar_usuarios).',
    input: {
        pagina: z.number().int().min(1).default(1).describe('Página da lista, começando em 1. Padrão: 1.'),
        limite: z.number().int().min(1).max(20).default(20).describe('Quantos grupos por página (1 a 20). Padrão: 20.')
    },
    handle: async ({ pagina, limite }) => {
        const { data } = await GroupService.list(getPagination({ page: pagina, limit: limite }))

        return data
    }
})
