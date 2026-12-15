import sequelize from '../../database/connections/sequelize.js'
import GroupModel from '../Models/GroupModel.js'
import GroupMemberModel from '../Models/GroupMemberModel.js'
import UserModel from '../Models/UserModel.js'
import CacheService from './CacheService.js'
import ChatService from './ChatService.js'
import { serviceError } from '../../utils/serviceError.js'
import { toPaginated } from '../../utils/pagination.js'
import { isUuid } from '../../utils/uuid.js'

/**
 * Grupos: CRUD (só o dono edita ou exclui) e a N×N usuário ↔ grupo (entrar e sair).
 * A participação é o que libera a sala do chat (isMember). A lista paginada fica no cache.
 */
const MAX_NAME_LENGTH = 80
const MAX_DESCRIPTION_LENGTH = 500

const OWNER_INCLUDE = { model: UserModel, as: 'owner', attributes: ['id', 'username', 'profile_name'] }

const MEMBERS_COUNT = {
    include: [
        [sequelize.literal('(SELECT COUNT(*) FROM group_members WHERE group_members.group_id = "GroupModel"."id")::int'), 'members_count']
    ]
}

async function forgetList() {
    return CacheService.forget('groups:list:*')
}

async function listFromDatabase({ page, limit, offset }) {
    const { rows, count } = await GroupModel.findAndCountAll({
        attributes: MEMBERS_COUNT,
        include: [OWNER_INCLUDE],
        order: [['created_at', 'DESC'], ['id', 'ASC']],
        limit: limit,
        offset: offset,
        distinct: true
    })

    return toPaginated({ page, limit, total: count, data: rows.map((row) => row.toJSON()) })
}

/** GET /groups: cache-aside, chave groups:list:<page>:<limit> */
async function list(pagination) {
    const key = `groups:list:${pagination.page}:${pagination.limit}`

    return CacheService.remember(key, 'groups', () => listFromDatabase(pagination))
}

/** GET /groups/:id */
async function find(groupId) {
    const group = await GroupModel.findByPk(groupId, { attributes: MEMBERS_COUNT, include: [OWNER_INCLUDE] })

    if (!group) {
        throw serviceError(404, 'Grupo não encontrado.')
    }

    return group
}

function cleanBody({ name, description } = {}) {
    const groupName = String(name ?? '').trim()
    const groupDescription = String(description ?? '').trim()

    if (groupName.length === 0 || groupName.length > MAX_NAME_LENGTH) {
        throw serviceError(400, `O nome do grupo precisa ter de 1 a ${MAX_NAME_LENGTH} caracteres.`)
    }

    if (groupDescription.length > MAX_DESCRIPTION_LENGTH) {
        throw serviceError(400, `A descrição pode ter até ${MAX_DESCRIPTION_LENGTH} caracteres.`)
    }

    return { name: groupName, description: groupDescription || null }
}

/** POST /groups: quem cria vira dono e membro */
async function create(userId, body) {
    const values = cleanBody(body)

    const group = await sequelize.transaction(async (transaction) => {
        const created = await GroupModel.create({ ...values, owner_id: userId }, { transaction })

        await GroupMemberModel.create({ user_id: userId, group_id: created.id }, { transaction })

        return created
    })

    await forgetList()

    return find(group.id)
}

async function findOwned(userId, groupId) {
    const group = await GroupModel.findByPk(groupId)

    if (!group) {
        throw serviceError(404, 'Grupo não encontrado.')
    }

    if (group.owner_id !== userId) {
        throw serviceError(403, 'Só o dono pode alterar ou excluir este grupo.')
    }

    return group
}

/** PUT /groups/:id */
async function update(userId, groupId, body) {
    const group = await findOwned(userId, groupId)
    const values = cleanBody(body)

    group.name = values.name
    group.description = values.description
    await group.save()
    await forgetList()

    return find(group.id)
}

/** DELETE /groups/:id: membros e mensagens saem junto (ON DELETE CASCADE) */
async function remove(userId, groupId) {
    const group = await findOwned(userId, groupId)

    await group.destroy()
    await forgetList()
    await ChatService.closeRoom(groupId)
}

/** GET /me/groups: os grupos de que participo */
async function listMine(userId) {
    const memberships = await GroupMemberModel.findAll({ where: { user_id: userId }, attributes: ['group_id'] })
    const groupIds = memberships.map((membership) => membership.group_id)

    if (groupIds.length === 0) {
        return []
    }

    return GroupModel.findAll({
        where: { id: groupIds },
        attributes: MEMBERS_COUNT,
        include: [OWNER_INCLUDE],
        order: [['name', 'ASC']]
    })
}

/** POST /me/groups { group_ids }: associa na N×N; o que já existia não duplica */
async function join(userId, groupIds) {
    if (!Array.isArray(groupIds) || groupIds.length === 0) {
        throw serviceError(400, 'Envie group_ids com pelo menos um grupo.')
    }

    if (!groupIds.every(isUuid)) {
        throw serviceError(400, 'Todo id de grupo precisa ser um UUID.')
    }

    const ids = [...new Set(groupIds)]
    const groups = await GroupModel.findAll({ where: { id: ids }, attributes: ['id'] })

    if (groups.length !== ids.length) {
        throw serviceError(404, 'Algum dos grupos não existe.')
    }

    const existing = await GroupMemberModel.findAll({ where: { user_id: userId, group_id: ids }, attributes: ['group_id'] })
    const existingIds = existing.map((membership) => membership.group_id)
    const addedIds = ids.filter((groupId) => !existingIds.includes(groupId))

    await GroupMemberModel.bulkCreate(addedIds.map((groupId) => ({ user_id: userId, group_id: groupId })))

    // A lista mostra quantos membros cada grupo tem
    if (addedIds.length > 0) {
        await forgetList()
    }

    return { added: addedIds, existing: existingIds }
}

/** DELETE /me/groups/:id: desassocia na N×N e tira a pessoa da sala do chat; o dono não sai do próprio grupo */
async function leave(userId, groupId) {
    const group = await GroupModel.findByPk(groupId, { attributes: ['id', 'owner_id'] })

    if (!group) {
        throw serviceError(404, 'Grupo não encontrado.')
    }

    if (group.owner_id === userId) {
        throw serviceError(400, 'O dono não sai do próprio grupo: para isso, exclua o grupo.')
    }

    const deleted = await GroupMemberModel.destroy({ where: { user_id: userId, group_id: groupId } })

    if (deleted === 0) {
        throw serviceError(404, 'Você não participa deste grupo.')
    }

    await forgetList()
    await ChatService.removeMember(userId, groupId)
}

/** A regra do chat: só quem tem a relação N×N com o grupo entra na sala */
async function isMember(userId, groupId) {
    const total = await GroupMemberModel.count({ where: { user_id: userId, group_id: groupId } })

    return total > 0
}

export default {
    list,
    find,
    create,
    update,
    remove,
    listMine,
    join,
    leave,
    isMember
}
