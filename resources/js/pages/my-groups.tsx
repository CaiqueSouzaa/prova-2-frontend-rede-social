import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { MyGroupsApp } from "../components/MyGroupsApp"

// V7 · Meus grupos (entrar e sair: relação N×N)
// A view (resources/my-groups.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <MyGroupsApp />
    </RequireAuth>
)
