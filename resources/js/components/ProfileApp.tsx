import type { Me, Post, ProfileView } from "../types/api"
import { profilePostsApi } from "../api/profilePostsApi"
import { useAxios } from "../hooks/useAxios"
import { usePaginated } from "../hooks/usePaginated"
import { Page } from "./Page"
import { Avatar } from "./Avatar"
import { RelationButtons } from "./RelationButtons"
import { PostFeed } from "./PostFeed"
import { Paginator } from "./Paginator"
import { CacheBadge } from "./CacheBadge"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

type ProfileAppProps = {
    username: string
}

const POSTS_PER_PAGE = 5

// V2 · Lista paginada: o perfil de uma pessoa e os posts dela, com "Anterior"/"Próxima" e o selo do cache
export function ProfileApp({ username }: ProfileAppProps) {
    const hasUsername = username !== ""
    const { data: me } = useAxios<Me>("/me")
    const profile = useAxios<ProfileView>(hasUsername ? `/users/${encodeURIComponent(username)}` : null)

    // O perfil e os posts saem juntos (em paralelo); se o perfil é privado para mim, os posts dão 403 e a tela mostra o cadeado
    const posts = usePaginated<Post>(hasUsername ? (pagination, signal) => profilePostsApi(username, pagination, signal) : null, POSTS_PER_PAGE)

    // Seguir, deixar de seguir, amizade: as contagens e o acesso aos posts podem mudar
    function handleRelationChange() {
        profile.refetch()
        posts.refetch()
    }

    const view = profile.data
    const isOwnProfile = view?.is_me ?? false

    return (
        <Page active={isOwnProfile ? "profile" : "search"} title={isOwnProfile ? "Meu perfil público" : "Perfil"} subtitle={isOwnProfile ? "Assim as outras pessoas veem você." : undefined}>
            {!hasUsername && <Alert variant="warning" message="Nenhum perfil informado. Use a busca para encontrar alguém." />}

            {profile.isLoading && view === null && <Loading label="Carregando o perfil..." />}

            {profile.error !== "" && <Alert variant="danger" message={profile.error} />}

            {view && (
                <section className="card profile-card mb-4">
                    <div className="card-body d-flex flex-column flex-sm-row gap-4 align-items-sm-center">
                        <Avatar user={view.user} size={96} />

                        <div className="flex-grow-1 d-flex flex-column gap-2">
                            <div>
                                <h2 className="h5 mb-0 d-flex align-items-center gap-2">
                                    {view.user.profile_name}
                                    {view.user.is_private && <span className="badge text-bg-light border fw-normal"><i className="fa-solid fa-lock me-1" aria-hidden="true"></i>Privado</span>}
                                </h2>
                                <span className="text-body-secondary">@{view.user.username}</span>
                            </div>

                            {view.user.bio && <p className="mb-0">{view.user.bio}</p>}

                            <ul className="profile-stats list-inline mb-0">
                                <li className="list-inline-item"><strong>{view.posts_count}</strong> posts</li>
                                <li className="list-inline-item"><strong>{view.followers_count}</strong> seguidores</li>
                                <li className="list-inline-item"><strong>{view.following_count}</strong> seguindo</li>
                                <li className="list-inline-item"><strong>{view.friends_count}</strong> amigos</li>
                            </ul>

                            {isOwnProfile && <a className="btn btn-outline-secondary btn-sm align-self-start" href="/me"><i className="fa-solid fa-user-pen me-1" aria-hidden="true"></i>Editar perfil</a>}

                            {!isOwnProfile && <RelationButtons key={`${view.follow?.id}-${view.follow?.status}-${view.friendship?.id}-${view.friendship?.status}`} profile={view} onChange={handleRelationChange} />}
                        </div>
                    </div>
                </section>
            )}

            {view && !view.can_see_posts && (
                <div className="card card-body text-center py-5">
                    <i className="fa-solid fa-lock fa-2x align-self-center text-body-secondary mb-2" aria-hidden="true"></i>
                    <h3 className="h6">Este perfil é privado</h3>
                    <p className="text-body-secondary mb-0">Siga @{view.user.username} (e espere o pedido ser aceito) ou seja amigo para ver os posts.</p>
                </div>
            )}

            {view?.can_see_posts && (
                <section>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h2 className="h6 mb-0">Posts</h2>
                        <CacheBadge cache={posts.cache} />
                    </div>

                    {posts.isLoading && posts.page === null && <Loading label="Carregando os posts..." />}

                    {posts.error !== "" && <Alert variant="danger" message={posts.error} />}

                    {posts.page && (
                        <>
                            <PostFeed
                                posts={posts.items}
                                meId={me?.id ?? null}
                                emptyText={`@${view.user.username} ainda não publicou nada.`}
                                onUpdate={posts.updateItem}
                            />
                            <Paginator page={posts.page} lastPage={posts.lastPage} isLoading={posts.isLoading} onPage={posts.goTo} />
                        </>
                    )}
                </section>
            )}
        </Page>
    )
}
