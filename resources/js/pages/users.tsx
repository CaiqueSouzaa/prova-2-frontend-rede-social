import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { UsersApp } from "../components/UsersApp"

// V2 · Pessoas (lista paginada)
// A view (resources/users.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <UsersApp />
    </RequireAuth>
)
