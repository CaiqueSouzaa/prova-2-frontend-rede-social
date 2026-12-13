import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import SearchService from '../Services/SearchService.js'
import { getPagination } from '../../utils/pagination.js'

export default createTool({
    name: 'buscar_usuarios',
    description:
        'Busca pessoas da rede social pelo nome de usuário (ex.: bruno.lima) ou pelo nome de perfil (ex.: Bruno Lima), ' +
        'tolerando erros de digitação. Use quando perguntarem se alguém tem conta, qual é o @ de uma pessoa ou ' +
        'quem tem determinado nome. Devolve id, nome de usuário, nome de perfil, bio e se o perfil é privado. ' +
        'Não use para listar grupos nem para ler mensagens; não devolve e-mail, senha nem posts.',
    input: {
        texto: z.string().min(1).describe('O nome (ou parte dele) a procurar, de usuário ou de perfil.'),
        pagina: z.number().int().min(1).default(1).describe('Página do resultado, começando em 1. Padrão: 1.')
    },
    handle: async ({ texto, pagina }) => {
        return SearchService.searchUsers(texto, getPagination({ page: pagina, limit: 10 }))
    }
})
