import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { ChatApp } from "../components/ChatApp"

// V9 · Chat dos grupos (chat.html?g=<id do grupo>)
// A view (resources/chat.html) entrega o #root; o grupo inicial vem da URL
const params = new URLSearchParams(window.location.search)
const initialGroupId = params.get("g") ?? ""

createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <ChatApp initialGroupId={initialGroupId} />
    </RequireAuth>
)
