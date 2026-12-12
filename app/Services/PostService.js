import sequelize from '../../database/connections/sequelize.js'
import PostModel from '../Models/PostModel.js'
import UserModel from '../Models/UserModel.js'
import CacheService from './CacheService.js'
import StorageService from './StorageService.js'
import FollowService from './FollowService.js'
import FriendshipService from './FriendshipService.js'
import { serviceError } from '../../utils/serviceError.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Regra de negócio dos posts: listar, criar, editar, excluir, a imagem do post e
 * canSeePosts, a regra única de quem vê os posts de uma pessoa.
 */
const MAX_TEXT_LENGTH = 2000

const AUTHOR_INCLUDE = { model: UserModel, as: 'author', attributes: ['id', 'username', 'profile_name', 'picture'] }

// Contagens calculadas pelo Postgres em cada post: o cache guarda a lista já com elas
const COUNT_ATTRIBUTES = {
    include: [
        [sequelize.literal('(SELECT COUNT(*) FROM likes WHERE likes.post_id = "PostModel"."id")::int'), 'likes_count'],
        [sequelize.literal('(SELECT COUNT(*) FROM comments WHERE comments.post_id = "PostModel"."id")::int'), 'comments_count']
    ]
}

/**
 * Vê os posts quem é o próprio dono, quem visita um perfil público,
 * quem é amigo do dono ou quem o segue com o pedido aceito.
 * É conferida a cada requisição e nunca fica em cache.
 */
async function canSeePosts(viewerId, owner) {
    if (owner.id === viewerId || !owner.is_private) {
        return true
    }

    const [isFriend, isFollower] = await Promise.all([
        FriendshipService.areFriends(viewerId, owner.id),
        FollowService.isAcceptedFollower(viewerId, owner.id)
    ])

    return isFriend || isFollower
}

async function listByAuthor(authorId, { page, limit, offset }) {
    const { rows, count } = await PostModel.findAndCountAll({
        where: { user_id: authorId },
        attributes: COUNT_ATTRIBUTES,
        include: [AUTHOR_INCLUDE],
        order: [['created_at', 'DESC'], ['id', 'ASC']],
        limit: limit,
        offset: offset,
        distinct: true
    })

    return toPaginated({ page, limit, total: count, data: rows.map((row) => row.toJSON()) })
}

/** GET /me/posts: o autor vem do token */
async function listMine(userId, pagination) {
    return listByAuthor(userId, pagination)
}

/** GET /users/:username/posts: a permissão é conferida antes do cache, e o cache não depende de quem vê */
async function listByUsername(viewerId, username, pagination) {
    const owner = await UserModel.findOne({
        where: { username: String(username ?? '') },
        attributes: ['id', 'is_private']
    })

    if (!owner) {
        throw serviceError(404, 'Usuário não encontrado.')
    }

    if (!(await canSeePosts(viewerId, owner))) {
        throw serviceError(403, 'Este perfil é privado: siga a pessoa ou seja amigo dela para ver os posts.')
    }

    const key = `posts:user:${owner.id}:${pagination.page}:${pagination.limit}`

    return CacheService.remember(key, 'user_posts', () => listByAuthor(owner.id, pagination))
}

async function findWithCounts(postId) {
    return PostModel.findByPk(postId, { attributes: COUNT_ATTRIBUTES, include: [AUTHOR_INCLUDE] })
}

/** Texto limpo, ou null: texto só com espaços conta como vazio */
function cleanText(text) {
    const value = String(text ?? '').trim()

    if (value.length > MAX_TEXT_LENGTH) {
        throw serviceError(400, `O texto do post pode ter até ${MAX_TEXT_LENGTH} caracteres.`)
    }

    return value || null
}

async function forgetAuthorCache(authorId) {
    return CacheService.forget(`posts:user:${authorId}:*`)
}

/** POST /me/posts: texto, imagem ou os dois */
async function create(userId, { text } = {}, image = null) {
    const postText = cleanText(text)

    if (!postText && !image) {
        throw serviceError(400, 'O post precisa de texto, imagem ou os dois.')
    }

    const imageName = image ? await StorageService.save('posts', image) : null
    const post = await PostModel.create({ user_id: userId, text: postText, image: imageName })

    await forgetAuthorCache(userId)

    return findWithCounts(post.id)
}

/** O post só é achado se o autor for quem está no token: de outra pessoa, 404 */
async function findOwned(userId, postId) {
    const post = await PostModel.findOne({ where: { id: postId, user_id: userId } })

    if (!post) {
        throw serviceError(404, 'Post não encontrado.')
    }

    return post
}

/** PUT /me/posts/:id: troca o texto, troca a imagem ou tira a imagem (remove_image) */
async function update(userId, postId, { text, remove_image } = {}, image = null) {
    const post = await findOwned(userId, postId)

    const postText = (text === undefined) ? post.text : cleanText(text)
    const isRemovingImage = remove_image === true || remove_image === 'true'
    const keptImage = isRemovingImage ? null : post.image

    if (!postText && !image && !keptImage) {
        throw serviceError(400, 'O post precisa de texto, imagem ou os dois.')
    }

    const previousImage = post.image
    const nextImage = image ? await StorageService.save('posts', image) : keptImage

    post.text = postText
    post.image = nextImage
    await post.save()

    if (previousImage !== nextImage) {
        await StorageService.remove('posts', previousImage)
    }

    await forgetAuthorCache(userId)

    return findWithCounts(post.id)
}

/** DELETE /me/posts/:id: comentários, curtidas e notificações do post saem junto (ON DELETE CASCADE) */
async function remove(userId, postId) {
    const post = await findOwned(userId, postId)

    await post.destroy()
    await StorageService.remove('posts', post.image)
    await forgetAuthorCache(userId)
}

/** Post que quem está no token pode ver: usado pelas curtidas, pelos comentários e pela imagem */
async function findVisible(viewerId, postId) {
    const post = await PostModel.findByPk(postId, {
        include: [{ model: UserModel, as: 'author', attributes: ['id', 'is_private'] }]
    })

    if (!post) {
        throw serviceError(404, 'Post não encontrado.')
    }

    if (!(await canSeePosts(viewerId, post.author))) {
        throw serviceError(403, 'Você não pode ver os posts desta pessoa.')
    }

    return post
}

/** GET /posts/:id/image */
async function getImagePath(viewerId, postId) {
    const post = await findVisible(viewerId, postId)
    const target = await StorageService.find('posts', post.image)

    if (!target) {
        throw serviceError(404, 'Este post não tem imagem.')
    }

    return target
}

export default {
    canSeePosts,
    listMine,
    listByUsername,
    create,
    update,
    remove,
    findVisible,
    getImagePath,
    forgetAuthorCache
}
