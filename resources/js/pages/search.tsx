import { createRoot } from "react-dom/client"
import { RequireAuth } from "../components/RequireAuth"
import { SearchApp } from "../components/SearchApp"

// V8 · Busca de pessoas (search.html?q=<termo>)
// A view (resources/search.html) entrega o #root; o termo inicial vem da URL
const params = new URLSearchParams(window.location.search)
const initialQuery = params.get("q") ?? ""

createRoot(document.getElementById("root")!).render(
    <RequireAuth>
        <SearchApp initialQuery={initialQuery} />
    </RequireAuth>
)
