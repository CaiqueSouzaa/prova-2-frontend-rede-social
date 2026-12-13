import { useState } from "react"
import type { FormEvent } from "react"
import type { Group, GroupCreate } from "../types/api"
import { groupApi } from "../api/groupApi"
import { getErrorMessage } from "../utils/getErrorMessage"
import { MAX_GROUP_DESCRIPTION, MAX_GROUP_NAME } from "../utils/validation"
import { Alert } from "./Alert"

type GroupFormProps = {
    group?: Group | null
    onSaved: (group: Group) => void
    onCancel: () => void
}

type GroupFormFields = { [Field in keyof GroupCreate]: NonNullable<GroupCreate[Field]> }

// Criar (sem group) ou editar (com group) um grupo. O mesmo groupApi atende os dois
export function GroupForm({ group = null, onSaved, onCancel }: GroupFormProps) {
    const [fields, setFields] = useState<GroupFormFields>({ name: group?.name ?? "", description: group?.description ?? "" })
    const [error, setError] = useState("")
    const [isSaving, setIsSaving] = useState(false)

    const nameError = fields.name.trim() === "" ? "Dê um nome ao grupo." : fields.name.length > MAX_GROUP_NAME ? `O nome pode ter até ${MAX_GROUP_NAME} caracteres.` : ""
    const descriptionError = fields.description.length > MAX_GROUP_DESCRIPTION ? `A descrição pode ter até ${MAX_GROUP_DESCRIPTION} caracteres.` : ""
    const isValid = nameError === "" && descriptionError === ""

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError("")

        if (!isValid) {
            setError(nameError || descriptionError)
            return
        }

        setIsSaving(true)

        try {
            const description = fields.description.trim()
            const body: GroupCreate = { name: fields.name.trim(), description: description === "" ? null : description }
            const saved = group ? await groupApi.update(group.id, body) : await groupApi.create(body)
            onSaved(saved)
            return
        } catch (err) {
            // 403: só o dono altera o grupo
            setError(getErrorMessage(err, "Não foi possível salvar o grupo"))
        }

        setIsSaving(false)
    }

    return (
        <form className="card mb-4" onSubmit={handleSubmit} noValidate>
            <div className="card-body d-flex flex-column gap-3">
                <h2 className="h6 mb-0">{group ? `Editar "${group.name}"` : "Novo grupo"}</h2>

                <div>
                    <label className="form-label" htmlFor="group-name">Nome</label>
                    <input
                        id="group-name"
                        className={`form-control ${fields.name !== "" && nameError !== "" ? "is-invalid" : ""}`}
                        maxLength={MAX_GROUP_NAME}
                        value={fields.name}
                        autoFocus
                        onChange={event => setFields(current => ({ ...current, name: event.target.value }))}
                    />
                </div>

                <div>
                    <label className="form-label" htmlFor="group-description">Descrição</label>
                    <textarea
                        id="group-description"
                        className={`form-control ${descriptionError !== "" ? "is-invalid" : ""}`}
                        rows={2}
                        value={fields.description}
                        onChange={event => setFields(current => ({ ...current, description: event.target.value }))}
                    ></textarea>
                    <div className="form-text">{fields.description.length}/{MAX_GROUP_DESCRIPTION}</div>
                </div>

                {error !== "" && <Alert variant="danger" message={error} onClose={() => setError("")} />}

                <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving || !isValid}>{isSaving ? "Salvando..." : group ? "Salvar" : "Criar grupo"}</button>
                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={isSaving} onClick={onCancel}>Cancelar</button>
                </div>
            </div>
        </form>
    )
}
