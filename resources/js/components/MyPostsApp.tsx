import { useState } from "react"
import type { Me, Post } from "../types/api"
import { myPostListApi } from "../api/myPostListApi"
import { postDeleteApi } from "../api/postDeleteApi"
import { useAxios } from "../hooks/useAxios"
import { usePaginated } from "../hooks/usePaginated"
import { Page } from "./Page"
import { PostForm } from "./PostForm"
import { PostFeed } from "./PostFeed"
import { Paginator } from "./Paginator"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

// V5 · Entidade do usuário: o CRUD dos meus posts (1×N). A lista fica aqui e desce para os cards (estado levantado)
export function MyPostsApp() {
    const { data: me } = useAxios<Me>("/me")
    const posts = usePaginated<Post>((pagination, signal) => myPostListApi(pagination, signal))
    const [editingId, setEditingId] = useState<string | null>(null)
    const [notice, setNotice] = useState("")

    // Criar: o post novo é o mais recente, então volta para a página 1 e busca de novo
    function handleCreated() {
        setNotice("Post publicado.")
        posts.goTo(1)
        posts.refetch()
    }

    function handleEdited(post: Post) {
        posts.updateItem(post)
        setEditingId(null)
        setNotice("Post atualizado.")
    }

    async function handleDelete(post: Post) {
        await postDeleteApi(post.id)
        setNotice("Post excluído.")
        posts.refetch()
    }

    return (
        <Page active="my-posts" title="Meus posts" subtitle={me ? `Olá, ${me.profile_name}. O que você quer contar hoje?` : undefined}>
            <div className="d-flex flex-column gap-3">
                <PostForm onSaved={handleCreated} />

                {notice !== "" && <Alert variant="success" message={notice} onClose={() => setNotice("")} />}

                {posts.isLoading && posts.page === null && <Loading label="Carregando seus posts..." />}

                {posts.error !== "" && <Alert variant="danger" message={posts.error} />}

                {posts.page && (
                    <>
                        <PostFeed
                            posts={posts.items}
                            meId={me?.id ?? null}
                            emptyText="Você ainda não publicou nada. Que tal o primeiro post?"
                            onUpdate={posts.updateItem}
                            onEdit={post => setEditingId(post.id)}
                            onDelete={handleDelete}
                            editingId={editingId}
                            renderEditor={post => <PostForm post={post} onSaved={handleEdited} onCancel={() => setEditingId(null)} />}
                        />
                        <Paginator page={posts.page} lastPage={posts.lastPage} isLoading={posts.isLoading} onPage={posts.goTo} />
                    </>
                )}
            </div>
        </Page>
    )
}
