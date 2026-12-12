import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import UserModel from '../Models/UserModel.js'
import { isUuid } from '../../utils/uuid.js'
import { serviceError } from '../../utils/serviceError.js'

/**
 * Regra de autenticação compartilhada: o AuthMiddleware (API) e o handshake do websocket
 * validam o token pelo mesmo Service, e o login assina por ele.
 */

/** O login vale JWT_EXPIRES_IN_SECONDS (1 dia); o cookie auth_token tem o mesmo max-age */
function tokenLifetimeSeconds() {
    return Number(process.env.JWT_EXPIRES_IN_SECONDS) || 86400
}

/** JWT com o UUID do usuário, assinado com o JWT_SECRET do .env e com expiração */
function signToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: tokenLifetimeSeconds()
    })
}

/**
 * Devolve o UUID do usuário que está no token.
 * Lança TokenExpiredError (expirado) ou JsonWebTokenError (inválido): quem chama decide a mensagem.
 */
function verifyToken(token) {
    const { id } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })

    if (!isUuid(id)) {
        throw new jwt.JsonWebTokenError('o id do token não é um UUID')
    }

    return id
}

/**
 * POST /login: confere a senha com bcrypt.compare e devolve o JWT e quanto tempo ele vale
 * (o frontend grava o cookie auth_token com esse max-age). E-mail ou senha errados: 401, sem dizer qual.
 */
async function login(email, password) {
    const cleanEmail = String(email ?? '').trim().toLowerCase()
    const cleanPassword = String(password ?? '')

    if (!cleanEmail || !cleanPassword) {
        throw serviceError(400, 'Informe o e-mail e a senha.')
    }

    const user = await UserModel.scope('withPassword').findOne({ where: { email: cleanEmail } })
    const isPasswordValid = user !== null && await bcrypt.compare(cleanPassword, user.password)

    if (!isPasswordValid) {
        throw serviceError(401, 'E-mail ou senha inválidos.')
    }

    return {
        token: signToken(user.id),
        max_age: tokenLifetimeSeconds()
    }
}

export default {
    tokenLifetimeSeconds,
    signToken,
    verifyToken,
    login
}
