import CommentModel from '../Models/CommentModel.js'
import PostModel from '../Models/PostModel.js'
import UserModel from '../Models/UserModel.js'
import SendNotificationJob from '../Jobs/SendNotificationJob.js'
import PostService from './PostService.js'
import { serviceError } from '../../utils/serviceError.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Comentários: quem vê o post comenta (regra canSeePosts) e o autor do post é notificado;
 * só o autor do comentário edita ou exclui. Tudo apaga o cache dos posts do autor do post.
 */
const MAX_TEXT_LENGTH = 1000
const NOTIFICATION_QUEUE = 'notification'

const AUTHOR_INCLUDE = { model: UserModel, as: 'author', attributes: ['id', 'username', 'profile_name', 'picture'] }

function cleanText(text) {
    const value = String(text ?? '').trim()

    if (!value) {
        throw serviceError(400, 'Escreva o comentário.')
    }

    if (value.length > MAX_TEXT_LENGTH) {
        throw serviceError(400, `O comentário pode ter até ${MAX_TEXT_LENGTH} caracteres.`)
    }

    return value
}

async function forgetPostCache(postId) {
    const post = await PostModel.findByPk(postId, { attributes: ['user_id'] })

    if (!post) {
        return
    }

    await PostService.forgetAuthorCache(post.user_id)
}

/** GET /posts/:id/comments: do mais antigo para o mais novo */
async function list(viewerId, postId, { page, limit, offset }) {
    await PostService.findVisible(viewerId, postId)

    const { rows, count } = await CommentModel.findAndCountAll({
        where: { post_id: postId },
        include: [AUTHOR_INCLUDE],
        order: [['created_at', 'ASC'], ['id', 'ASC']],
        limit: limit,
        offset: offset,
        distinct: true
    })

    return toPaginated({ page, limit, total: count, data: rows })
}

/** POST /posts/:id/comments */
async function create(userId, postId, { text } = {}) {
    const commentText = cleanText(text)
    const post = await PostService.findVisible(userId, postId)
    const comment = await CommentModel.create({ post_id: postId, user_id: userId, text: commentText })

    await PostService.forgetAuthorCache(post.user_id)

    if (post.user_id !== userId) {
        await SendNotificationJob.dispatch(NOTIFICATION_QUEUE, {
            type: 'post_comment',
            recipientId: post.user_id,
            actorId: userId,
            postId: postId
        })
    }

    return CommentModel.findByPk(comment.id, { include: [AUTHOR_INCLUDE] })
}

/** Só o autor acha o próprio comentário: de outra pessoa, 404 */
async function findOwned(userId, commentId) {
    const comment = await CommentModel.findOne({ where: { id: commentId, user_id: userId } })

    if (!comment) {
        throw serviceError(404, 'Comentário não encontrado.')
    }

    return comment
}

/** PUT /me/comments/:id */
async function update(userId, commentId, { text } = {}) {
    const comment = await findOwned(userId, commentId)

    comment.text = cleanText(text)
    await comment.save()
    await forgetPostCache(comment.post_id)

    return CommentModel.findByPk(comment.id, { include: [AUTHOR_INCLUDE] })
}

/** DELETE /me/comments/:id */
async function remove(userId, commentId) {
    const comment = await findOwned(userId, commentId)

    await comment.destroy()
    await forgetPostCache(comment.post_id)
}

export default {
    list,
    create,
    update,
    remove
}
