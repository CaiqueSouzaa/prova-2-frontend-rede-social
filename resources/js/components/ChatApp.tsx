import { useState } from "react"
import type { Group, Me } from "../types/api"
import { useAxios } from "../hooks/useAxios"
import { Page } from "./Page"
import { ChatRoom } from "./ChatRoom"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

type ChatAppProps = {
    initialGroupId: string
}

// V9 · Chat: só os grupos de que participo aparecem; escolher um monta a sala dele
export function ChatApp({ initialGroupId }: ChatAppProps) {
    const me = useAxios<Me>("/me")
    const groups = useAxios<Group[]>("/me/groups")
    const [selectedId, setSelectedId] = useState(initialGroupId)

    const myGroups = groups.data ?? []
    const selected = myGroups.find(group => group.id === selectedId) ?? myGroups[0] ?? null

    function handleSelect(groupId: string) {
        setSelectedId(groupId)
        window.history.replaceState(null, "", `/chat?g=${groupId}`)
    }

    return (
        <Page active="chat" title="Chat" subtitle="Mensagens em tempo real com quem participa dos seus grupos." width="wide">
            {(groups.isLoading || me.isLoading) && <Loading label="Carregando seus grupos..." />}
            {groups.error !== "" && <Alert variant="danger" message={groups.error} />}
            {me.error !== "" && <Alert variant="danger" message={me.error} />}

            {groups.data && myGroups.length === 0 && (
                <div className="card card-body text-center py-5">
                    <i className="fa-regular fa-comments fa-2x align-self-center text-body-secondary mb-2" aria-hidden="true"></i>
                    <p className="mb-2">Você ainda não participa de nenhum grupo.</p>
                    <a className="btn btn-primary btn-sm align-self-center" href="/my-groups">Escolher grupos</a>
                </div>
            )}

            {me.data && selected && (
                <div className="row g-3">
                    <nav className="col-lg-4" aria-label="Meus grupos">
                        <div className="list-group chat-group-list">
                            {myGroups.map(group => {
                                const isActive = group.id === selected.id

                                return (
                                    <button
                                        key={group.id}
                                        type="button"
                                        className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${isActive ? "active" : ""}`}
                                        aria-current={isActive ? "true" : undefined}
                                        onClick={() => handleSelect(group.id)}
                                    >
                                        <span className="text-truncate">{group.name}</span>
                                        <span className="badge rounded-pill text-bg-light border">{group.members_count}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </nav>

                    <div className="col-lg-8">
                        <ChatRoom key={selected.id} group={selected} meId={me.data.id} />
                    </div>
                </div>
            )}
        </Page>
    )
}
