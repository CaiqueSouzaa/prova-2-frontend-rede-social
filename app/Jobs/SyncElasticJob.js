import { createJob } from '../../utils/job.js'
import SearchService from '../Services/SearchService.js'

/**
 * Fila sync-elastic. Despachado pelo cadastro, pela edição e pela exclusão da conta, e pelo Command reindex.
 * Recebe só o id: o Service lê o estado atual no Postgres e espelha no Elasticsearch.
 * É o ÚNICO que escreve no índice: sem este worker no ar, a busca não muda.
 */
export default createJob({
    name: 'SyncElasticJob',
    handle: async (payload) => {
        const { userId } = payload

        const result = await SearchService.sync(userId)

        console.log(`Usuário ${userId} sincronizado no Elasticsearch: ${result}`)
    }
})
