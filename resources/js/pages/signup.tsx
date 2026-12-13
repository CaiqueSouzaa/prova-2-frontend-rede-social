import { createRoot } from "react-dom/client"
import { AuthCard } from "../components/AuthCard"
import { SignupForm } from "../components/SignupForm"

// V1 · Cadastro
// A view (resources/signup.html) entrega o #root; o formulário vive em resources/js/components
createRoot(document.getElementById("root")!).render(
    <AuthCard>
        <SignupForm />
    </AuthCard>
)
