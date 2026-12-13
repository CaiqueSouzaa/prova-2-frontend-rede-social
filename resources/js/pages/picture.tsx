import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { PictureApp } from "../components/PictureApp"

// V4 · Foto de perfil (upload com FormData e preview)
// A view (resources/picture.html) entrega o #root; sem token, o RequireAuth manda para o login
createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <PictureApp />
    </RequireAuth>
)
