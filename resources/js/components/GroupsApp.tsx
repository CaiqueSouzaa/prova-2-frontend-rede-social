import { useState } from "react"
import type { Group, Me } from "../types/api"
import { groupApi } from "../api/groupApi"
import { useAxios } from "../hooks/useAxios"
import { usePaginated } from "../hooks/usePaginated"
import { getErrorMessage } from "../utils/getErrorMessage"
import { Page } from "./Page"
import { GroupForm } from "./GroupForm"
import { Paginator } from "./Paginator"
import { CacheBadge } from "./CacheBadge"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

// Qual formulário está aberto: nenhum, o de criar ou o de editar um grupo
type FormState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; group: Group }

// V6 · Outra entidade: o CRUD completo de grupos, em tabela paginada com o selo do cache.
// Reaproveita o mesmo usePaginated, Paginator e CacheBadge da V2
export function GroupsApp() {
    const { data: me } = useAxios<Me>("/me")
    const groups = usePaginated<Group>((pagination, signal) => groupApi.list(pagination, signal))
    const [form, setForm] = useState<FormState>({ mode: "closed" })
    const [confirmingId, setConfirmingId] = useState<string | null>(null)
    const [notice, setNotice] = useState("")
    const [error, setError] = useState("")

    function handleSaved(group: Group) {
        setNotice(form.mode === "edit" ? `Grupo "${group.name}" atualizado.` : `Grupo "${group.name}" criado. Você é dono e membro dele.`)
        setForm({ mode: "closed" })
        groups.refetch()
    }

    async function handleDelete(group: Group) {
        setError("")

        try {
            await groupApi.remove(group.id)
            setNotice(`Grupo "${group.name}" excluído.`)
            setConfirmingId(null)
            groups.refetch()
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível excluir o grupo"))
        }
    }

    const actions = (
        <div className="d-flex align-items-center gap-2">
            <CacheBadge cache={groups.cache} />
            {form.mode === "closed" && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ mode: "create" })}>
                    <i className="fa-solid fa-plus me-1" aria-hidden="true"></i>Novo grupo
                </button>
            )}
        </div>
    )

    return (
        <Page active="groups" title="Grupos" subtitle="Todos os grupos da rede. Para entrar ou sair, use Meus grupos." width="wide" actions={actions}>
            {form.mode !== "closed" && (
                <GroupForm
                    key={form.mode === "edit" ? form.group.id : "new"}
                    group={form.mode === "edit" ? form.group : null}
                    onSaved={handleSaved}
                    onCancel={() => setForm({ mode: "closed" })}
                />
            )}

            {notice !== "" && <Alert variant="success" message={notice} onClose={() => setNotice("")} />}
            {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}

            {groups.isLoading && groups.page === null && <Loading label="Carregando os grupos..." />}
            {groups.error !== "" && <Alert variant="danger" message={groups.error} />}

            {groups.page && (
                <div className="card">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th scope="col">Grupo</th>
                                    <th scope="col">Dono</th>
                                    <th scope="col" className="text-center">Membros</th>
                                    <th scope="col" className="text-end">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {groups.items.length === 0 && (
                                    <tr><td colSpan={4} className="text-center text-body-secondary py-4">Nenhum grupo ainda. Crie o primeiro.</td></tr>
                                )}

                                {groups.items.map(group => {
                                    const isOwner = group.owner_id === me?.id
                                    const isConfirming = confirmingId === group.id

                                    return (
                                        <tr key={group.id}>
                                            <td>
                                                <div className="fw-semibold">{group.name}</div>
                                                <div className="small text-body-secondary text-truncate group-description">{group.description ?? "Sem descrição"}</div>
                                            </td>
                                            <td className="small">
                                                <a href={`/profile?u=${encodeURIComponent(group.owner.username)}`}>@{group.owner.username}</a>
                                                {isOwner && <span className="badge text-bg-light border ms-1">você</span>}
                                            </td>
                                            <td className="text-center">{group.members_count}</td>
                                            <td className="text-end text-nowrap">
                                                {isOwner && !isConfirming && (
                                                    <>
                                                        <button type="button" className="btn btn-light btn-sm me-1" onClick={() => setForm({ mode: "edit", group })}>Editar</button>
                                                        <button type="button" className="btn btn-light btn-sm text-danger" onClick={() => setConfirmingId(group.id)}>Excluir</button>
                                                    </>
                                                )}
                                                {isOwner && isConfirming && (
                                                    <>
                                                        <button type="button" className="btn btn-danger btn-sm me-1" onClick={() => handleDelete(group)}>Excluir de vez</button>
                                                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setConfirmingId(null)}>Cancelar</button>
                                                    </>
                                                )}
                                                {!isOwner && <span className="small text-body-secondary">só o dono altera</span>}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {groups.page && <Paginator page={groups.page} lastPage={groups.lastPage} isLoading={groups.isLoading} onPage={groups.goTo} />}
        </Page>
    )
}
