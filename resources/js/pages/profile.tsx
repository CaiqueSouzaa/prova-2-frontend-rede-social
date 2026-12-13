import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { ProfileApp } from "../components/ProfileApp"

// V2 · Perfil de uma pessoa, com os posts paginados (profile.html?u=<nome de usuário>)
// A view (resources/profile.html) entrega o #root; o nome de usuário vem da URL
const params = new URLSearchParams(window.location.search)
const username = params.get("u")?.trim() ?? ""

createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <ProfileApp username={username} />
    </RequireAuth>
)
