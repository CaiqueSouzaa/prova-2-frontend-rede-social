import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { GroupsApp } from "../components/GroupsApp"

// V6 · Grupos (CRUD)
// A view (resources/groups.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <GroupsApp />
    </RequireAuth>
)
