import { useEffect, useRef, useState } from "react"
import { isCancel } from "axios"
import type { Group, Me, Paginated } from "../types/api"
import { groupApi } from "../api/groupApi"
import { myGroupListApi } from "../api/myGroupListApi"
import { myGroupJoinApi } from "../api/myGroupJoinApi"
import { myGroupLeaveApi } from "../api/myGroupLeaveApi"
import { useAxios } from "../hooks/useAxios"
import { getErrorMessage } from "../utils/getErrorMessage"
import { Page } from "./Page"
import { Paginator } from "./Paginator"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

const PAGE_SIZE = 10

/** Marca ou desmarca um grupo: devolve um array NOVO (o estado nunca é alterado no lugar) */
export const toggleGroup = (selectedIds: string[], groupId: string): string[] => {
    const isSelected = selectedIds.includes(groupId)
    if (isSelected) {
        return selectedIds.filter((id) => id !== groupId)
    }
    return [...selectedIds, groupId]
}

const groupsText = (count: number): string => `${count} ${count === 1 ? "grupo" : "grupos"}`

/** "você entrou em 1 grupo e saiu de 2 grupos" (só as partes que aconteceram) */
const summarize = (joined: number, left: number): string => {
    const parts = [
        ...(joined > 0 ? [`você entrou em ${groupsText(joined)}`] : []),
        ...(left > 0 ? [`${joined > 0 ? "" : "você "}saiu de ${groupsText(left)}`] : []),
    ]

    return parts.join(" e ")
}

// V7 · Relação N×N: uma caixa por grupo; salvar associa (POST com o array de ids) e desassocia (DELETE por grupo)
export function MyGroupsApp() {
    const { data: me } = useAxios<Me>("/me")
    const [page, setPage] = useState(1)
    const [groups, setGroups] = useState<Paginated<Group> | null>(null)
    const [memberIds, setMemberIds] = useState<string[]>([])
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")
    const [attempt, setAttempt] = useState(0)
    const hasSelectionRef = useRef(false)

    // Os grupos da página e os meus grupos são independentes: as duas chamadas saem juntas (Promise.all)
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            setIsLoading(true)
            setError("")

            try {
                const [{ data: pageOfGroups }, mine] = await Promise.all([
                    groupApi.list({ page, limit: PAGE_SIZE }, controller.signal),
                    myGroupListApi(controller.signal),
                ])
                const mineIds = mine.map(group => group.id)

                setGroups(pageOfGroups)
                setMemberIds(mineIds)

                // A seleção nasce do servidor só uma vez: trocar de página não apaga o que já marquei
                if (!hasSelectionRef.current) {
                    setSelectedIds(mineIds)
                    hasSelectionRef.current = true
                }
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar os grupos"))
            }

            setIsLoading(false)
        }

        load()

        return () => controller.abort()
    }, [page, attempt])

    const toJoin = selectedIds.filter(id => !memberIds.includes(id))
    const toLeave = memberIds.filter(id => !selectedIds.includes(id))
    const changes = toJoin.length + toLeave.length

    async function handleSave() {
        setIsSaving(true)
        setError("")
        setNotice("")

        try {
            // Associar (um POST com o array) e desassociar (um DELETE por grupo), tudo junto
            await Promise.all([
                ...(toJoin.length > 0 ? [myGroupJoinApi(toJoin)] : []),
                ...toLeave.map(groupId => myGroupLeaveApi(groupId)),
            ])

            setNotice(`Pronto: ${summarize(toJoin.length, toLeave.length)}.`)
            hasSelectionRef.current = false
            setAttempt(current => current + 1)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível salvar"))
        }

        setIsSaving(false)
    }

    function handleUndo() {
        setSelectedIds(memberIds)
        setNotice("")
    }

    const lastPage = groups ? Math.max(1, Math.ceil(groups.total / groups.limit)) : 1

    return (
        <Page active="my-groups" title="Meus grupos" subtitle="Marque os grupos de que você quer participar e salve. Só quem participa entra no chat do grupo.">
            {isLoading && groups === null && <Loading label="Carregando os grupos..." />}
            {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}
            {notice !== "" && <Alert variant="success" message={notice} onClose={() => setNotice("")} />}

            {groups && (
                <>
                    <ul className="list-group mb-3">
                        {groups.data.length === 0 && <li className="list-group-item text-body-secondary">Nenhum grupo ainda. Crie um em Grupos.</li>}

                        {groups.data.map(group => {
                            const isOwner = group.owner_id === me?.id
                            const isChecked = isOwner || selectedIds.includes(group.id)
                            const isMember = memberIds.includes(group.id)
                            const isChanged = !isOwner && isChecked !== isMember

                            return (
                                <li key={group.id} className={`list-group-item d-flex align-items-center gap-3 ${isChanged ? "is-changed" : ""}`}>
                                    <input
                                        id={`group-${group.id}`}
                                        className="form-check-input mt-0 flex-shrink-0"
                                        type="checkbox"
                                        checked={isChecked}
                                        disabled={isOwner || isSaving}
                                        onChange={() => setSelectedIds(current => toggleGroup(current, group.id))}
                                    />
                                    <label className="flex-grow-1" htmlFor={`group-${group.id}`}>
                                        <span className="fw-semibold d-block">{group.name}</span>
                                        <span className="small text-body-secondary">{group.members_count} {group.members_count === 1 ? "membro" : "membros"} · dono @{group.owner.username}</span>
                                    </label>
                                    {isOwner && <span className="badge text-bg-light border">dono</span>}
                                    {isChanged && <span className="badge rounded-pill text-bg-dark">{isChecked ? "vai entrar" : "vai sair"}</span>}
                                </li>
                            )
                        })}
                    </ul>

                    <Paginator page={groups} lastPage={lastPage} isLoading={isLoading} onPage={setPage} />

                    <div className="d-flex align-items-center gap-2 save-bar">
                        <button type="button" className="btn btn-primary" disabled={changes === 0 || isSaving} onClick={handleSave}>
                            {isSaving ? "Salvando..." : changes === 0 ? "Nada para salvar" : `Salvar ${changes} ${changes === 1 ? "alteração" : "alterações"}`}
                        </button>
                        {changes > 0 && <button type="button" className="btn btn-outline-secondary" disabled={isSaving} onClick={handleUndo}>Desfazer</button>}
                    </div>
                </>
            )}
        </Page>
    )
}
