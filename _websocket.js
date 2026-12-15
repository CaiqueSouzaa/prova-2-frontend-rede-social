import { Command } from 'commander'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import app from './bootstrap/app.js'
import loadEvents from './utils/loadEvents.js'
import { register } from './utils/metrics.js'
import rabbit from './database/connections/rabbit.js'
import ParseCookiesMiddleware from './app/Http/Middlewares/ParseCookiesMiddleware.js'
import AuthService from './app/Services/AuthService.js'
import PresenceService from './app/Services/PresenceService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/** Inicializador */
app()

const program = new Command()

program
    .name('websocket')
    .description('Servidor WebSocket: segura as conexões dos clients e distribui eventos pelo RabbitMQ')
    .option('--exchange <exchange>', 'Nome do exchange fanout que este servidor assina')
    .option('--port <port>', 'Porta do servidor WebSocket')
    .parse(process.argv)

const options = program.opts()
const exchange = options.exchange || 'notifications'
const port = Number(options.port || 3001)

const events = await loadEvents(path.join(__dirname, 'app', 'Events'))

if (Object.keys(events).length === 0) {
    console.warn('Atenção: nenhum Event registrado em app/Events')
}

// O mesmo servidor HTTP atende o Socket.IO (/socket.io/) e o /metrics do Prometheus (os Events despacham Jobs).
// O nginx só repassa /socket.io/: o /metrics só é alcançado pela data-network
const httpServer = createServer(async (request, response) => {
    if (request.url !== '/metrics') {
        response.writeHead(404)
        return response.end()
    }

    response.setHeader('Content-Type', register.contentType)
    return response.end(await register.metrics())
})

const io = new Server(httpServer, { serveClient: false })

// O handshake é uma requisição HTTP: o mesmo ParseCookiesMiddleware da API lê o cookie auth_token
io.engine.use(ParseCookiesMiddleware)

// JWT no handshake, vindo do cookie: a conexão só abre com token válido, e o id fica em socket.data.userId.
// O client nunca diz quem ele é no payload (API Contextual dentro do websocket)
io.use((socket, next) => {
    const token = socket.request.cookies?.auth_token

    if (!token) {
        return next(new Error('Token ausente'))
    }

    try {
        socket.data.userId = AuthService.verifyToken(token)
        return next()
    } catch (error) {
        const message = (error.name === 'TokenExpiredError') ? 'Token expirado' : 'Token inválido'
        return next(new Error(message))
    }
})

await rabbit.connect()
await PresenceService.reset()

// O Event só enxerga "notify": o exchange fica preso aqui, na hora de montar
const notify = (event, payload) => rabbit.notify(exchange, event, payload)

io.on('connection', (socket) => {
    console.log(`Cliente conectado: ${socket.id}`)

    // Sala pessoal: as notificações de cada pessoa chegam por ela
    socket.join(`user:${socket.data.userId}`)

    for (const event of Object.values(events)) {
        socket.on(event.name, (payload) => {
            event.handle(payload, { socket, notify }).catch((error) => {
                console.error(`Erro no Event ${event.name}:`, error)
            })
        })
    }

    socket.on('disconnect', () => {
        console.log(`Cliente saiu: ${socket.id}`)
    })
})

// Volta do exchange: cria a fila dinâmica DESTE servidor e entrega aos SEUS clients que estão na sala (payload.room)
await rabbit.subscribe(exchange, (event, payload) => {
    if (!payload?.room) {
        console.warn(`Evento ${event} sem sala: ninguém recebe`)
        return
    }

    io.to(payload.room).emit(event, payload)

    // Quem perdeu o acesso (saiu do grupo, grupo excluído) recebe o aviso e deixa a sala payload.leaveRoom
    if (payload.leaveRoom) {
        io.in(payload.room).socketsLeave(payload.leaveRoom)
    }

    // Conta excluída: fecha as conexões da pessoa
    if (payload.disconnect) {
        io.in(payload.room).disconnectSockets()
    }
})

const shutdown = async () => {
    console.log('\nEncerrando websocket...')
    io.close()
    await rabbit.close()
    process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

httpServer.listen(port, () => {
    console.log(`Websocket iniciado na porta ${port}. Exchange: ${exchange}`)
})
