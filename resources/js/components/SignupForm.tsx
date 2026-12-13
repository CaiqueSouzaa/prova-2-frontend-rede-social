import { useState } from "react"
import type { FormEvent } from "react"
import type { UserCreate } from "../types/api"
import { userCreateApi } from "../api/userCreateApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { MIN_PASSWORD, validateProfileName, validateUsername } from "../utils/validation"
import { Alert } from "./Alert"

const EMPTY_FORM: UserCreate = { username: "", profile_name: "", email: "", password: "" }

// V1 · Cadastro: o nome de usuário é conferido a cada tecla; com erro, o botão não envia
export function SignupForm() {
    const [form, setForm] = useState<UserCreate>(EMPTY_FORM)
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(false)

    const usernameError = form.username === "" ? "" : validateUsername(form.username)
    const profileNameError = form.profile_name === "" ? "" : validateProfileName(form.profile_name)
    const passwordError = form.password !== "" && form.password.length < MIN_PASSWORD ? `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.` : ""
    const isComplete = Object.values(form).every(value => value.trim() !== "")
    const isValid = isComplete && usernameError === "" && profileNameError === "" && passwordError === ""

    // Um handler para todos os campos: o name do input diz qual chave do formulário muda
    function handleField(field: keyof UserCreate, value: string) {
        setForm(current => ({ ...current, [field]: value }))
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")

        if (!isValid) {
            setError("Confira os campos destacados.")
            return
        }

        setIsLoading(true)

        try {
            await userCreateApi({ ...form, email: form.email.trim(), profile_name: form.profile_name.trim() })
            window.location.href = "/login?created=1"
            return
        } catch (err) {
            // 409: nome de usuário (ou e-mail) não disponível; a mensagem não diz de quem é
            setError(getErrorMessage(err, "Não foi possível criar a conta"))
        }

        setIsLoading(false)
    }

    return (
        <form className="d-flex flex-column gap-3" onSubmit={handleSubmit} noValidate>
            <div className="text-center mb-2">
                <span className="auth-mark" aria-hidden="true"><i className="fa-solid fa-circle-nodes"></i></span>
                <h1 className="h4 mt-3 mb-1">Criar conta</h1>
                <p className="text-body-secondary small mb-0">Leva menos de um minuto.</p>
            </div>

            <div>
                <label className="form-label" htmlFor="signup-username">Nome de usuário</label>
                <div className="input-group has-validation">
                    <span className="input-group-text">@</span>
                    <input
                        id="signup-username"
                        className={`form-control ${usernameError !== "" ? "is-invalid" : ""}`}
                        placeholder="nome.sobrenome"
                        autoComplete="username"
                        autoFocus
                        maxLength={45}
                        value={form.username}
                        onChange={event => handleField("username", event.target.value)}
                        aria-describedby="signup-username-help"
                    />
                    {usernameError !== "" && <div className="invalid-feedback">{usernameError}</div>}
                </div>
                <div id="signup-username-help" className="form-text">Letras minúsculas, números, ponto e sublinhado, até 45.</div>
            </div>

            <div>
                <label className="form-label" htmlFor="signup-profile-name">Nome de perfil</label>
                <input
                    id="signup-profile-name"
                    className={`form-control ${profileNameError !== "" ? "is-invalid" : ""}`}
                    placeholder="Nome Sobrenome"
                    autoComplete="name"
                    maxLength={45}
                    value={form.profile_name}
                    onChange={event => handleField("profile_name", event.target.value)}
                />
                {profileNameError !== "" && <div className="invalid-feedback">{profileNameError}</div>}
            </div>

            <div>
                <label className="form-label" htmlFor="signup-email">E-mail</label>
                <input
                    id="signup-email"
                    type="email"
                    className="form-control"
                    placeholder="nome@email.com"
                    autoComplete="email"
                    value={form.email}
                    onChange={event => handleField("email", event.target.value)}
                />
            </div>

            <div>
                <label className="form-label" htmlFor="signup-password">Senha</label>
                <input
                    id="signup-password"
                    type="password"
                    className={`form-control ${passwordError !== "" ? "is-invalid" : ""}`}
                    placeholder={`pelo menos ${MIN_PASSWORD} caracteres`}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={event => handleField("password", event.target.value)}
                />
                {passwordError !== "" && <div className="invalid-feedback">{passwordError}</div>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg mt-2" disabled={isLoading || !isValid}>
                {isLoading ? "Criando..." : "Criar conta"}
            </button>

            {error !== "" && <Alert variant="danger" message={error} />}

            <p className="text-center small mb-0">
                Já tem conta? <a href="/login">Entrar</a>
            </p>
        </form>
    )
}
