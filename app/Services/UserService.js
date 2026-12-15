import bcrypt from 'bcrypt'
import UserModel, { USER_PUBLIC_ATTRIBUTES } from '../Models/UserModel.js'
import PostModel from '../Models/PostModel.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'
import CacheService from './CacheService.js'
import ChatService from './ChatService.js'
import StorageService from './StorageService.js'
import FollowService from './FollowService.js'
import FriendshipService from './FriendshipService.js'
import PostService from './PostService.js'
import { serviceError } from '../../utils/serviceError.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Regra de negócio do usuário: cadastro, o próprio perfil (/me), foto, exclusão da conta
 * e o perfil que outra pessoa vê. Criar, editar e excluir despacham o SyncElasticJob:
 * quem escreve no índice do Elasticsearch é o worker sync-elastic, nunca este Service.
 */
const USERNAME_PATTERN = /^[a-z0-9_.]{1,45}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6
const MAX_PROFILE_NAME_LENGTH = 45
const MAX_BIO_LENGTH = 300
const USERNAME_TAKEN = 'Nome de usuário não disponível para uso.'
const EMAIL_TAKEN = 'Não foi possível criar a conta com esse e-mail.'
const SYNC_QUEUE = 'sync-elastic'

/** Só o que qualquer pessoa pode ver: sem senha e sem e-mail */
function toPublic(user) {
    return Object.fromEntries(USER_PUBLIC_ATTRIBUTES.map((field) => [field, user.get(field)]))
}

/** Regras do nome de usuário e do nome de perfil, iguais no cadastro e na edição */
function validateNames(username, profileName) {
    if (!USERNAME_PATTERN.test(username)) {
        throw serviceError(400, 'O nome de usuário aceita só letras minúsculas, números, _ e . (até 45).')
    }

    if (profileName.length === 0 || profileName.length > MAX_PROFILE_NAME_LENGTH) {
        throw serviceError(400, 'O nome de perfil precisa ter de 1 a 45 caracteres.')
    }
}

/** Nome já usado por outra pessoa: a resposta não diz quem o usa */
async function isUsernameTaken(username, exceptUserId = null) {
    const user = await UserModel.findOne({ where: { username }, attributes: ['id'] })

    return user !== null && user.id !== exceptUserId
}

/** Corrida entre dois cadastros iguais: o índice único do banco responde, e a mensagem é a mesma */
function toUniqueError(error) {
    if (error.name !== 'SequelizeUniqueConstraintError') {
        return error
    }

    const isEmail = Object.keys(error.fields ?? {}).includes('email')

    return serviceError(409, isEmail ? EMAIL_TAKEN : USERNAME_TAKEN)
}

async function dispatchSync(userId) {
    return SyncElasticJob.dispatch(SYNC_QUEUE, { userId })
}

async function forgetList() {
    return CacheService.forget('users:list:*')
}

async function listFromDatabase({ page, limit, offset }) {
    const { rows, count } = await UserModel.findAndCountAll({
        attributes: USER_PUBLIC_ATTRIBUTES,
        order: [['profile_name', 'ASC'], ['id', 'ASC']],
        limit: limit,
        offset: offset
    })

    return toPaginated({ page, limit, total: count, data: rows.map((row) => row.toJSON()) })
}

/** GET /users: cache-aside, chave users:list:<page>:<limit>; só os dados públicos de cada pessoa */
async function list(pagination) {
    const key = `users:list:${pagination.page}:${pagination.limit}`

    return CacheService.remember(key, 'users', () => listFromDatabase(pagination))
}

/** O próprio perfil (com e-mail, sem senha): só GET /me e PUT /me devolvem isso */
async function findMe(userId) {
    const user = await UserModel.findByPk(userId)

    if (!user) {
        throw serviceError(404, 'Usuário não encontrado.')
    }

    return user
}

async function findByUsername(username) {
    const user = await UserModel.findOne({
        where: { username: String(username ?? '') },
        attributes: USER_PUBLIC_ATTRIBUTES
    })

    if (!user) {
        throw serviceError(404, 'Usuário não encontrado.')
    }

    return user
}

/** Cadastro público (POST /users): senha com bcrypt; responde na hora e a busca é atualizada pelo Job */
async function create({ username, profile_name, email, password }) {
    const cleanUsername = String(username ?? '')
    const cleanProfileName = String(profile_name ?? '').trim()
    const cleanEmail = String(email ?? '').trim().toLowerCase()
    const cleanPassword = String(password ?? '')

    validateNames(cleanUsername, cleanProfileName)

    if (!EMAIL_PATTERN.test(cleanEmail)) {
        throw serviceError(400, 'Informe um e-mail válido.')
    }

    if (cleanPassword.length < MIN_PASSWORD_LENGTH) {
        throw serviceError(400, `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
    }

    if (await isUsernameTaken(cleanUsername)) {
        throw serviceError(409, USERNAME_TAKEN)
    }

    const emailOwner = await UserModel.findOne({ where: { email: cleanEmail }, attributes: ['id'] })

    if (emailOwner) {
        throw serviceError(409, EMAIL_TAKEN)
    }

    const user = await UserModel.create({
        username: cleanUsername,
        profile_name: cleanProfileName,
        email: cleanEmail,
        password: await bcrypt.hash(cleanPassword, 10)
    }).catch((error) => {
        throw toUniqueError(error)
    })

    await forgetList()
    await dispatchSync(user.id)

    return findMe(user.id)
}

/** PUT /me: nomes, bio e público/privado. Privado → público aceita na hora os pedidos para seguir pendentes */
async function update(userId, body = {}) {
    const user = await findMe(userId)

    const username = String(body.username ?? user.username)
    const profileName = String(body.profile_name ?? user.profile_name).trim()
    const bio = String(body.bio ?? user.bio ?? '').trim()
    const isPrivate = (body.is_private === undefined) ? user.is_private : (body.is_private === true || body.is_private === 'true')
    const wasPrivate = user.is_private

    validateNames(username, profileName)

    if (bio.length > MAX_BIO_LENGTH) {
        throw serviceError(400, `A bio pode ter até ${MAX_BIO_LENGTH} caracteres.`)
    }

    if (await isUsernameTaken(username, userId)) {
        throw serviceError(409, USERNAME_TAKEN)
    }

    user.username = username
    user.profile_name = profileName
    user.bio = bio || null
    user.is_private = isPrivate

    await user.save().catch((error) => {
        throw toUniqueError(error)
    })

    if (wasPrivate && !isPrivate) {
        await FollowService.acceptAllPending(userId)
    }

    // Os posts em cache levam os nomes do autor
    await CacheService.forget(`posts:user:${userId}:*`)
    await forgetList()
    await dispatchSync(userId)

    return findMe(userId)
}

/** DELETE /me: apaga tudo da pessoa (ON DELETE CASCADE no banco) e as imagens dela no storage */
async function remove(userId) {
    const user = await findMe(userId)
    const posts = await PostModel.findAll({ where: { user_id: userId }, attributes: ['image'] })

    await user.destroy()

    await Promise.all([
        StorageService.remove('users', user.picture),
        ...posts.map((post) => StorageService.remove('posts', post.image))
    ])

    // As curtidas e os comentários dela mudam as contagens dos posts de outras pessoas,
    // e os grupos de que era dona somem da lista
    await CacheService.forget('posts:user:*')
    await CacheService.forget('groups:list:*')
    await forgetList()
    await ChatService.disconnectUser(userId)
    await dispatchSync(userId)
}

/** POST /me/picture: grava a foto nova, salva o nome e apaga a antiga */
async function updatePicture(userId, file) {
    if (!file) {
        throw serviceError(400, 'Envie uma imagem no campo image.')
    }

    const user = await findMe(userId)
    const previousPicture = user.picture

    user.picture = await StorageService.save('users', file)
    await user.save()

    await StorageService.remove('users', previousPicture)
    await CacheService.forget(`posts:user:${userId}:*`)
    await forgetList()

    return user
}

async function picturePathOf(user) {
    const target = await StorageService.find('users', user.picture)

    if (!target) {
        throw serviceError(404, 'Esta pessoa não tem foto de perfil.')
    }

    return target
}

async function getMyPicture(userId) {
    return picturePathOf(await findMe(userId))
}

/** A foto aparece até em perfil privado */
async function getPictureByUsername(username) {
    return picturePathOf(await findByUsername(username))
}

/** GET /users/:username: o perfil que quem está no token vê, com a relação entre os dois */
async function getProfile(viewerId, username) {
    const owner = await findByUsername(username)

    const [canSeePosts, follow, friendship, followCounts, friendsCount, postsCount] = await Promise.all([
        PostService.canSeePosts(viewerId, owner),
        FollowService.relation(viewerId, owner.id),
        FriendshipService.relation(viewerId, owner.id),
        FollowService.counts(owner.id),
        FriendshipService.countFriends(owner.id),
        PostModel.count({ where: { user_id: owner.id } })
    ])

    return {
        user: toPublic(owner),
        is_me: owner.id === viewerId,
        can_see_posts: canSeePosts,
        followers_count: followCounts.followers,
        following_count: followCounts.following,
        friends_count: friendsCount,
        posts_count: postsCount,
        follow: follow,
        friendship: friendship
    }
}

export default {
    USERNAME_PATTERN,
    toPublic,
    list,
    findMe,
    findByUsername,
    create,
    update,
    remove,
    updatePicture,
    getMyPicture,
    getPictureByUsername,
    getProfile
}
