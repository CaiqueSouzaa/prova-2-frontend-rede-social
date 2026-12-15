import type { User } from "../types/api"
import { userListApi } from "../api/userListApi"
import { usePaginated } from "../hooks/usePaginated"
import { Page } from "./Page"
import { Avatar } from "./Avatar"
import { Paginator } from "./Paginator"
import { CacheBadge } from "./CacheBadge"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

const PAGE_SIZE = 5

// V2 · Lista paginada: o diretório de pessoas em tabela, com Anterior, Próxima e o selo do cache.
// Para procurar por nome existe a busca (V8); aqui se folheia a rede inteira
export function UsersApp() {
    const users = usePaginated<User>((pagination, signal) => userListApi(pagination, signal), PAGE_SIZE)

    return (
        <Page active="users" title="Pessoas" subtitle="Todo mundo da rede, em ordem alfabética." width="wide" actions={<CacheBadge cache={users.cache} />}>
            {users.isLoading && users.page === null && <Loading label="Carregando as pessoas..." />}
            {users.error !== "" && <Alert variant="danger" message={users.error} />}

            {users.page && (
                <>
                    <div className="card">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th scope="col">Pessoa</th>
                                        <th scope="col">Bio</th>
                                        <th scope="col">Perfil</th>
                                        <th scope="col" className="text-end">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.items.map(user => (
                                        <tr key={user.id}>
                                            <td>
                                                <div className="d-flex align-items-center gap-3">
                                                    <Avatar user={user} size={40} />
                                                    <div className="lh-sm">
                                                        <div className="fw-semibold">{user.profile_name}</div>
                                                        <div className="small text-body-secondary">@{user.username}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="small text-body-secondary">
                                                <div className="text-truncate group-description">{user.bio ?? "Sem bio"}</div>
                                            </td>
                                            <td className="small text-nowrap">
                                                <i className={`fa-solid ${user.is_private ? "fa-lock" : "fa-earth-americas"} me-1`} aria-hidden="true"></i>
                                                {user.is_private ? "Privado" : "Público"}
                                            </td>
                                            <td className="text-end">
                                                <a className="btn btn-light btn-sm text-nowrap" href={`/profile?u=${encodeURIComponent(user.username)}`} aria-label={`Ver o perfil de ${user.profile_name}`}>Ver perfil</a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <Paginator page={users.page} lastPage={users.lastPage} isLoading={users.isLoading} onPage={users.goTo} />
                </>
            )}
        </Page>
    )
}
