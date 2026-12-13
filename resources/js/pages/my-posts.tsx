import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { MyPostsApp } from "../components/MyPostsApp"

// V5 · Meus posts (página inicial depois do login)
// A view (resources/my-posts.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <MyPostsApp />
    </RequireAuth>
)
