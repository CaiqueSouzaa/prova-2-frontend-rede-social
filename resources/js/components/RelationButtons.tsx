import { useState } from "react"
import type { FollowRelation, FriendshipRelation, ProfileView } from "../types/api"
import { followCreateApi } from "../api/followCreateApi"
import { followDeleteApi } from "../api/followDeleteApi"
import { friendRequestCreateApi } from "../api/friendRequestCreateApi"
import { friendRequestAcceptApi } from "../api/friendRequestAcceptApi"
import { friendRequestRejectApi } from "../api/friendRequestRejectApi"
import { friendshipDeleteApi } from "../api/friendshipDeleteApi"
import { getErrorMessage } from "../utils/getErrorMessage"

type RelationButtonsProps = {
    profile: ProfileView
    onChange: () => void
}

// Os botões de seguir e de amizade: o rótulo muda logo depois do clique, conforme a relação que a API devolve
export function RelationButtons({ profile, onChange }: RelationButtonsProps) {
    const [follow, setFollow] = useState<FollowRelation | null>(profile.follow)
    const [friendship, setFriendship] = useState<FriendshipRelation | null>(profile.friendship)
    const [isBusy, setIsBusy] = useState(false)
    const [error, setError] = useState("")
    const username = profile.user.username

    // Toda ação segue o mesmo molde: chama a API, atualiza o botão e avisa o perfil para recontar
    async function run(action: () => Promise<void>, fallback: string) {
        setIsBusy(true)
        setError("")

        try {
            await action()
            onChange()
        } catch (err) {
            setError(getErrorMessage(err, fallback))
        }

        setIsBusy(false)
    }

    const handleFollow = () => run(async () => {
        if (follow) {
            await followDeleteApi(follow.id)
            setFollow(null)
            return
        }

        setFollow(await followCreateApi(username))
    }, "Não foi possível atualizar o seguir")

    const handleFriendship = () => run(async () => {
        if (friendship) {
            await friendshipDeleteApi(friendship.id)
            setFriendship(null)
            return
        }

        const created = await friendRequestCreateApi(username)
        setFriendship({ ...created, is_requester: true })
    }, "Não foi possível atualizar a amizade")

    const handleAccept = (friendshipId: string) => run(async () => {
        const accepted = await friendRequestAcceptApi(friendshipId)
        setFriendship(current => current ? { ...current, status: accepted.status } : current)
    }, "Não foi possível aceitar o pedido")

    const handleReject = (friendshipId: string) => run(async () => {
        await friendRequestRejectApi(friendshipId)
        setFriendship(null)
    }, "Não foi possível recusar o pedido")

    const followLabel = follow === null ? "Seguir" : follow.status === "pending" ? "Cancelar pedido para seguir" : "Deixar de seguir"
    const isReceivedRequest = friendship !== null && friendship.status === "pending" && !friendship.is_requester
    const friendshipLabel = friendship === null ? "Pedir amizade" : friendship.status === "pending" ? "Cancelar pedido de amizade" : "Desfazer amizade"

    return (
        <div className="d-flex flex-column gap-2">
            <div className="d-flex flex-wrap gap-2">
                <button type="button" className={`btn btn-sm ${follow === null ? "btn-primary" : "btn-outline-secondary"}`} disabled={isBusy} onClick={handleFollow}>
                    <i className={`fa-solid ${follow === null ? "fa-user-plus" : "fa-user-minus"} me-1`} aria-hidden="true"></i>{followLabel}
                </button>

                {isReceivedRequest && friendship && (
                    <>
                        <button type="button" className="btn btn-sm btn-success" disabled={isBusy} onClick={() => handleAccept(friendship.id)}>
                            <i className="fa-solid fa-check me-1" aria-hidden="true"></i>Aceitar amizade
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-danger" disabled={isBusy} onClick={() => handleReject(friendship.id)}>
                            Recusar
                        </button>
                    </>
                )}

                {!isReceivedRequest && (
                    <button type="button" className={`btn btn-sm ${friendship === null ? "btn-outline-primary" : "btn-outline-secondary"}`} disabled={isBusy} onClick={handleFriendship}>
                        <i className={`fa-solid ${friendship === null ? "fa-handshake" : "fa-handshake-slash"} me-1`} aria-hidden="true"></i>{friendshipLabel}
                    </button>
                )}
            </div>

            {follow?.status === "pending" && <small className="text-body-secondary">Pedido para seguir enviado. Falta a pessoa aceitar.</small>}
            {isReceivedRequest && <small className="text-body-secondary">@{username} pediu sua amizade.</small>}
            {error !== "" && <small className="text-danger" role="alert">{error}</small>}
        </div>
    )
}
