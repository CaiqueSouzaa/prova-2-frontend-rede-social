import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import type { Me, MeUpdate } from "../types/api"
import { meUpdateApi } from "../api/meUpdateApi"
import { meDeleteApi } from "../api/meDeleteApi"
import { useAxios } from "../hooks/useAxios"
import { clearAuthCookie } from "../utils/authCookie"
import { closeSocket } from "../utils/socket"
import { getErrorMessage } from "../utils/getErrorMessage"
import { MAX_BIO, validateProfileName, validateUsername } from "../utils/validation"
import { Page } from "./Page"
import { notifyMeUpdated } from "./Header"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

// O formulário usa os campos do MeUpdate, todos preenchidos (a bio vazia vira null só na hora de enviar)
type MeForm = { [Field in keyof Required<MeUpdate>]: NonNullable<MeUpdate[Field]> }

const toForm = ({ username, profile_name, bio, is_private }: Me): MeForm => ({ username, profile_name, bio: bio ?? "", is_private })

// V3 · Meu perfil: formulário controlado com os dados do PRÓPRIO usuário (GET /me e PUT /me, sem id na URL)
export function MeApp() {
    const me = useAxios<Me>("/me")
    const [form, setForm] = useState<MeForm | null>(null)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")
    const [isSaving, setIsSaving] = useState(false)
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const usernameRef = useRef<HTMLInputElement>(null)

    const isFormReady = form !== null

    // Os dados chegaram: preenche o formulário
    useEffect(() => {
        if (me.data === null) return

        setForm(toForm(me.data))
    }, [me.data])

    // O formulário apareceu na tela: põe o foco no primeiro campo (antes disso a ref ainda é null)
    useEffect(() => {
        if (!isFormReady) return

        usernameRef.current?.focus()
    }, [isFormReady])

    if (me.isLoading || me.error !== "" || form === null) {
        return (
            <Page active="me" title="Editar perfil">
                {me.isLoading && <Loading label="Carregando seus dados..." />}
                {me.error !== "" && <Alert variant="danger" message={me.error} />}
            </Page>
        )
    }

    const usernameError = validateUsername(form.username)
    const profileNameError = validateProfileName(form.profile_name)
    const bioError = form.bio.length > MAX_BIO ? `A bio pode ter até ${MAX_BIO} caracteres.` : ""
    const isValid = usernameError === "" && profileNameError === "" && bioError === ""
    const isBecomingPublic = me.data?.is_private === true && !form.is_private

    function handleField<Field extends keyof MeForm>(field: Field, value: MeForm[Field]) {
        setForm(current => current ? { ...current, [field]: value } : current)
        setNotice("")
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")
        setNotice("")

        if (!form || !isValid) {
            setError("Confira os campos destacados.")
            usernameRef.current?.focus()
            return
        }

        setIsSaving(true)

        try {
            const bio = form.bio.trim()
            const updated = await meUpdateApi({ ...form, profile_name: form.profile_name.trim(), bio: bio === "" ? null : bio })
            setForm(toForm(updated))
            setNotice("Perfil salvo.")
            notifyMeUpdated()
        } catch (err) {
            // 409: o nome de usuário já é de outra pessoa
            setError(getErrorMessage(err, "Não foi possível salvar o perfil"))
        }

        setIsSaving(false)
    }

    async function handleDelete() {
        setIsDeleting(true)
        setError("")

        try {
            await meDeleteApi()
            closeSocket()
            clearAuthCookie()
            window.location.href = "/login"
            return
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível excluir a conta"))
        }

        setIsDeleting(false)
    }

    return (
        <Page active="me" title="Editar perfil" subtitle={me.data?.email}>
            <form className="card" onSubmit={handleSubmit} noValidate>
                <div className="card-body d-flex flex-column gap-3">
                    <div>
                        <label className="form-label" htmlFor="me-username">Nome de usuário</label>
                        <div className="input-group has-validation">
                            <span className="input-group-text">@</span>
                            <input
                                ref={usernameRef}
                                id="me-username"
                                className={`form-control ${usernameError !== "" ? "is-invalid" : ""}`}
                                maxLength={45}
                                value={form.username}
                                onChange={event => handleField("username", event.target.value)}
                            />
                            {usernameError !== "" && <div className="invalid-feedback">{usernameError}</div>}
                        </div>
                        <div className="form-text">Letras minúsculas, números, ponto e sublinhado. Pode ser trocado quando quiser.</div>
                    </div>

                    <div>
                        <label className="form-label" htmlFor="me-profile-name">Nome de perfil</label>
                        <input
                            id="me-profile-name"
                            className={`form-control ${profileNameError !== "" ? "is-invalid" : ""}`}
                            maxLength={45}
                            value={form.profile_name}
                            onChange={event => handleField("profile_name", event.target.value)}
                        />
                        {profileNameError !== "" && <div className="invalid-feedback">{profileNameError}</div>}
                    </div>

                    <div>
                        <label className="form-label" htmlFor="me-bio">Bio</label>
                        <textarea
                            id="me-bio"
                            className={`form-control ${bioError !== "" ? "is-invalid" : ""}`}
                            rows={3}
                            value={form.bio}
                            onChange={event => handleField("bio", event.target.value)}
                        ></textarea>
                        <div className={`form-text ${bioError !== "" ? "text-danger" : ""}`}>{form.bio.length}/{MAX_BIO}</div>
                    </div>

                    <div className="form-check form-switch">
                        <input
                            id="me-private"
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={form.is_private}
                            onChange={event => handleField("is_private", event.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="me-private">Perfil privado</label>
                        <div className="form-text">
                            {form.is_private
                                ? "Só amigos e quem você aceitar como seguidor veem os seus posts. A foto e a bio continuam visíveis."
                                : "Qualquer pessoa vê os seus posts."}
                        </div>
                    </div>

                    {isBecomingPublic && <Alert variant="info" message="Ao salvar como público, os pedidos para seguir pendentes são aceitos na hora." />}

                    {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}
                    {notice !== "" && <Alert variant="success" message={notice} onClose={() => setNotice("")} />}

                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-primary" disabled={isSaving || !isValid}>{isSaving ? "Salvando..." : "Salvar"}</button>
                        <a className="btn btn-outline-secondary" href={`/profile?u=${encodeURIComponent(me.data?.username ?? "")}`}>Ver meu perfil</a>
                    </div>
                </div>
            </form>

            <section className="card border-danger-subtle mt-4">
                <div className="card-body">
                    <h2 className="h6 text-danger">Excluir conta</h2>
                    <p className="small text-body-secondary">Apaga a conta e tudo o que é dela: posts, imagens, comentários, curtidas, amizades, grupos de que você é dona ou dono e mensagens.</p>

                    {!isConfirmingDelete && (
                        <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setIsConfirmingDelete(true)}>Excluir minha conta</button>
                    )}

                    {isConfirmingDelete && (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <strong className="small">Tem certeza? Não dá para desfazer.</strong>
                            <button type="button" className="btn btn-danger btn-sm" disabled={isDeleting} onClick={handleDelete}>{isDeleting ? "Excluindo..." : "Excluir de vez"}</button>
                            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={isDeleting} onClick={() => setIsConfirmingDelete(false)}>Cancelar</button>
                        </div>
                    )}
                </div>
            </section>
        </Page>
    )
}
