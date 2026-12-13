import { useEffect, useState } from "react"
import { isCancel } from "axios"
import type { Post } from "../types/api"
import { likeListApi } from "../api/likeListApi"

type UseLikedPostsResult = {
    likedIds: string[]
    setLiked: (postId: string, isLiked: boolean) => void
}

/**
 * Quais dos posts na tela eu curti. A lista de posts pode vir do cache (igual para todo mundo);
 * a curtida é de cada pessoa, então vem à parte, de GET /me/likes?post_ids=...
 */
export function useLikedPosts(posts: Post[]): UseLikedPostsResult {
    const [likedIds, setLikedIds] = useState<string[]>([])
    const postIdsKey = posts.map(post => post.id).join(",")

    useEffect(() => {
        const postIds = postIdsKey === "" ? [] : postIdsKey.split(",")
        const controller = new AbortController()

        async function load() {
            try {
                const ids = await likeListApi(postIds, controller.signal)
                setLikedIds(ids)
            } catch (err) {
                if (isCancel(err)) return
                setLikedIds([])
            }
        }

        load()

        return () => controller.abort()
    }, [postIdsKey])

    function setLiked(postId: string, isLiked: boolean) {
        setLikedIds(current => {
            const others = current.filter(id => id !== postId)

            return isLiked ? [...others, postId] : others
        })
    }

    return { likedIds, setLiked }
}
