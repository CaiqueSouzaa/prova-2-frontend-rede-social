import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { MeApp } from "../components/MeApp"

// V3 · Meu perfil (API Contextual: GET e PUT /me, sem id na URL)
// A view (resources/me.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <MeApp />
    </RequireAuth>
)
