import { createRoot } from "react-dom/client"
import { AuthCard } from "../components/AuthCard"
import { LoginForm } from "../components/LoginForm"
import { hasValidToken } from "../utils/authCookie"

// V1 · Login
// A view (resources/login.html) entrega o #root. Quem já tem o cookie válido vai direto para os meus posts
const params = new URLSearchParams(window.location.search)
const isAccountCreated = params.get("created") === "1"

if (hasValidToken()) {
    window.location.href = "/my-posts"
}

createRoot(document.getElementById("root")!).render(
    <AuthCard>
        <LoginForm isAccountCreated={isAccountCreated} />
    </AuthCard>
)
