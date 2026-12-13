import type { User } from "../types/api"
import { profilePictureApi } from "../api/profilePictureApi"
import { useBlobUrl } from "../hooks/useBlobUrl"

type AvatarProps = {
    user: Pick<User, "username" | "profile_name" | "picture">
    size?: number
}

// A mesma foto aparece muitas vezes na tela (cada post, cada comentário): baixa uma vez por arquivo
const pictureCache = new Map<string, Promise<Blob>>()

function loadPicture(username: string, picture: string): Promise<Blob> {
    const cached = pictureCache.get(picture)

    if (cached) return cached

    const request = profilePictureApi(username)
    pictureCache.set(picture, request)
    request.catch(() => pictureCache.delete(picture))

    return request
}

const initialsOf = (name: string): string =>
    name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase()

// Foto de perfil redonda; sem foto, as iniciais do nome de perfil
export function Avatar({ user, size = 40 }: AvatarProps) {
    const picture = user.picture ?? ""
    const { url } = useBlobUrl(picture === "" ? null : () => loadPicture(user.username, picture), picture)
    const style = { width: size, height: size }

    if (url) {
        return <img src={url} alt={`Foto de ${user.profile_name}`} className="avatar" style={style} />
    }

    return (
        <span className="avatar avatar-initials" style={{ ...style, fontSize: size * 0.38 }} aria-label={`Sem foto: ${user.profile_name}`}>
            {initialsOf(user.profile_name) || "?"}
        </span>
    )
}
