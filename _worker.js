import { Command } from 'commander'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import app from './bootstrap/app.js'
import loadJobs from './utils/loadJobs.js'
import rabbit from './database/connections/rabbit.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/** Inicializador */
app()

const program = new Command()

program
    .name('worker')
    .description('Worker RabbitMQ')
    .option('--queue <queue>', 'Nome da fila RabbitMQ')
    .parse(process.argv)

const options = program.opts()
const queue = options.queue || 'default'

const jobsPath = path.join(__dirname, 'app', 'Jobs')
const jobs = await loadJobs(jobsPath)

if (Object.keys(jobs).length === 0) {
    console.warn('Atenção: nenhum job registrado em app/Jobs')
}

process.on('SIGINT', async () => {
    console.log('\nEncerrando worker...')
    await rabbit.close()
    process.exit(0)
})

process.on('SIGTERM', async () => {
    console.log('\nEncerrando worker...')
    await rabbit.close()
    process.exit(0)
})

// A mensagem da fila é { job, payload }: job é o name do Job (createJob) que vai rodar
function readMessage(msg) {
    try {
        return JSON.parse(msg.content.toString())
    } catch (error) {
        console.error('Falha ao ler mensagem:', error)
        return null
    }
}

await rabbit.connect()

console.log(`Worker iniciado. Aguardando mensagens na fila: ${queue}`)

await rabbit.consume(queue, async (msg) => {
    if (!msg) {
        return
    }

    const data = readMessage(msg)

    if (!data) {
        return
    }

    const { job: jobName, payload } = data

    if (!jobName || !jobs[jobName]) {
        console.error(`Job não encontrado: ${jobName}`)
        return
    }

    try {
        await jobs[jobName](payload)
        console.log(`Job executado: ${jobName}`)
    } catch (error) {
        console.error(`Erro ao executar job ${jobName}:`, error)

        // O rabbit.consume tenta de novo e, se continuar falhando, guarda a mensagem na fila <fila>.failed
        throw error
    }
})
