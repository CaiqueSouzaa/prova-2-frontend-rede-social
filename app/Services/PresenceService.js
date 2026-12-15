import redis from '../../database/connections/redis.js'

/**
 * Quem está online em cada grupo do chat, no Redis: hash presence:group:<id>, com um campo por conexão
 * (o id do socket) e quem é como valor. É estado temporário da conexão: não vai para o Postgres.
 */
function keyOf(groupId) {
    return `presence:group:${groupId}`
}

async function join(groupId, socketId, user) {
    const value = JSON.stringify({ id: user.id, username: user.username, profile_name: user.profile_name })

    return redis.hSet(keyOf(groupId), socketId, value)
}

async function leave(groupId, socketId) {
    return redis.hDel(keyOf(groupId), socketId)
}

/** Tira todas as conexões da pessoa no grupo (ela pode estar em duas abas) */
async function leaveUser(groupId, userId) {
    const entries = await redis.hGetAll(keyOf(groupId))
    const socketIds = Object.keys(entries).filter((socketId) => JSON.parse(entries[socketId]).id === userId)

    await Promise.all(socketIds.map((socketId) => leave(groupId, socketId)))
}

/** Grupo excluído: ninguém mais está online nele */
async function clear(groupId) {
    return redis.del(keyOf(groupId))
}

/** Subida do websocket: apaga a presença de conexões que morreram com o processo anterior; quem reconecta entra de novo */
async function reset() {
    return redis.delByPattern(keyOf('*'))
}

/** Lista sem repetição (a mesma pessoa pode estar em duas abas), em ordem de nome de usuário */
async function online(groupId) {
    const entries = await redis.hGetAll(keyOf(groupId))
    const users = Object.values(entries).map((value) => JSON.parse(value))
    const usersById = new Map(users.map((user) => [user.id, user]))

    return [...usersById.values()].sort((first, second) => first.username.localeCompare(second.username))
}

export default {
    join,
    leave,
    leaveUser,
    clear,
    reset,
    online
}
