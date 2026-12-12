import LikeModel from '../Models/LikeModel.js'
import PostModel from '../Models/PostModel.js'
import SendNotificationJob from '../Jobs/SendNotificationJob.js'
import PostService from './PostService.js'
import NotificationService from './NotificationService.js'
import { serviceError } from '../../utils/serviceError.js'
import { isUuid } from '../../utils/uuid.js'

/**
 * Curtidas: a pivô N×N usuário ↔ post. Curtir notifica o autor (menos no próprio post);
 * descurtir apaga a notificação daquela curtida. As duas apagam o cache dos posts do autor.
 */
const NOTIFICATION_QUEUE = 'notification'
const MAX_POST_IDS = 50

async function summary(postId, isLiked) {
    const likesCount = await LikeModel.count({ where: { post_id: postId } })

    return { post_id: postId, is_liked: isLiked, likes_count: likesCount }
}

/** POST /me/likes: se já curtiu, não duplica */
async function like(userId, postId) {
    if (!isUuid(postId)) {
        throw serviceError(400, 'post_id precisa ser um UUID.')
    }

    const post = await PostService.findVisible(userId, postId)
    const [, isCreated] = await LikeModel.findOrCreate({ where: { user_id: userId, post_id: postId } })

    if (isCreated) {
        await PostService.forgetAuthorCache(post.user_id)
    }

    if (isCreated && post.user_id !== userId) {
        await SendNotificationJob.dispatch(NOTIFICATION_QUEUE, {
            type: 'post_like',
            recipientId: post.user_id,
            actorId: userId,
            postId: postId
        })
    }

    return summary(postId, true)
}

/** DELETE /me/likes/:postId */
async function unlike(userId, postId) {
    const post = await PostModel.findByPk(postId, { attributes: ['id', 'user_id'] })

    if (!post) {
        throw serviceError(404, 'Post não encontrado.')
    }

    const deleted = await LikeModel.destroy({ where: { user_id: userId, post_id: postId } })

    if (deleted > 0) {
        await PostService.forgetAuthorCache(post.user_id)
        await NotificationService.removeFor({ type: 'post_like', recipientId: post.user_id, actorId: userId, postId: postId })
    }

    return summary(postId, false)
}

/** GET /me/likes?post_ids=: quais desses posts eu curti (é por pessoa, fica fora do cache) */
async function likedAmong(userId, postIds) {
    const ids = postIds.filter(isUuid).slice(0, MAX_POST_IDS)

    if (ids.length === 0) {
        return []
    }

    const likes = await LikeModel.findAll({ where: { user_id: userId, post_id: ids }, attributes: ['post_id'] })

    return likes.map((item) => item.post_id)
}

export default {
    like,
    unlike,
    likedAmong
}
