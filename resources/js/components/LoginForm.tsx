import { useState } from "react"
import type { FormEvent } from "react"
import { loginApi } from "../api/loginApi"
import { saveAuthCookie } from "../utils/authCookie"
import { getErrorMessage } from "../utils/getErrorMessage"
import { Alert } from "./Alert"

type LoginFormProps = {
    isAccountCreated: boolean
}

// V1 · Login: e-mail e senha; o token vai para o cookie auth_token e a tela segue para os meus posts
export function LoginForm({ isAccountCreated }: LoginFormProps) {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")

        if (email.trim() === "" || password === "") {
            setError("Preencha o e-mail e a senha.")
            return
        }

        setIsLoading(true)

        try {
            const { token, max_age } = await loginApi({ email: email.trim(), password })

            // O cookie é o único lugar do token (path=/, SameSite=Strict); toda chamada e o websocket levam ele
            saveAuthCookie(token, max_age)
            window.location.href = "/my-posts"
            return
        } catch (err) {
            // 401: e-mail ou senha errados (a mensagem vem da API)
            setError(getErrorMessage(err, "Erro ao fazer login"))
        }

        setIsLoading(false)
    }

    return (
        <form className="d-flex flex-column gap-3" onSubmit={handleSubmit} noValidate>
            <div className="text-center mb-2">
                <span className="auth-mark" aria-hidden="true"><i className="fa-solid fa-circle-nodes"></i></span>
                <h1 className="h4 mt-3 mb-1">Entrar</h1>
                <p className="text-body-secondary small mb-0">Veja o que as pessoas próximas estão postando.</p>
            </div>

            {isAccountCreated && <Alert variant="success" message="Conta criada! Entre com o seu e-mail e a sua senha." />}

            <div>
                <label className="form-label" htmlFor="login-email">E-mail</label>
                <input
                    id="login-email"
                    type="email"
                    className="form-control"
                    placeholder="nome@email.com"
                    autoComplete="email"
                    required
                    autoFocus
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                />
            </div>

            <div>
                <label className="form-label" htmlFor="login-password">Senha</label>
                <input
                    id="login-password"
                    type="password"
                    className="form-control"
                    placeholder="sua senha"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                />
            </div>

            <button type="submit" className="btn btn-primary btn-lg mt-2" disabled={isLoading}>
                {isLoading ? "Entrando..." : "Entrar"}
            </button>

            {error !== "" && <Alert variant="danger" message={error} />}

            <p className="text-center small mb-0">
                Ainda não tem conta? <a href="/signup">Criar conta</a>
            </p>
        </form>
    )
}
