import rabbit from '../../database/connections/rabbit.js'
import sequelize from '../../database/connections/sequelize.js'
import UserModel from '../Models/UserModel.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'

/**
 * Popula o índice "users" com o que já está no Postgres sem indexar nada sozinho:
 * despacha um SyncElasticJob por usuário na fila sync-elastic, e quem indexa é o worker.
 */
export default {
    name: 'reindex',
    description: 'Despacha um SyncElasticJob por usuário (quem indexa no Elasticsearch é o worker sync-elastic)',

    async handle() {
        const users = await UserModel.findAll({ attributes: ['id'], order: [['created_at', 'ASC']] })

        // Uma conexão para todos os dispatches: o dispatch só fecha a conexão que ele mesmo abriu
        await rabbit.connect()

        try {
            for (const user of users) {
                await SyncElasticJob.dispatch('sync-elastic', { userId: user.id })
            }

            console.log(`${users.length} SyncElasticJob despachados na fila sync-elastic.`)
        } finally {
            await rabbit.close()
            await sequelize.close()
        }
    }
}
