import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { NotificationsApp } from "../components/NotificationsApp"

// V10 · Notificações e pedidos pendentes (tempo real)
// A view (resources/notifications.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <NotificationsApp />
    </RequireAuth>
)
