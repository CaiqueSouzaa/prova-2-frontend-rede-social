import bcrypt from 'bcrypt'
import zlib from 'node:zlib'
import StorageService from '../../app/Services/StorageService.js'

/**
 * Dados de exemplo de todas as entidades, inclusive as N×N (curtidas e membros de grupo).
 * Usuário de teste: caique@example.com / senha123 (todos usam a mesma senha, com bcrypt).
 * As imagens são PNGs gerados aqui mesmo (degradês), gravados em storage/users e storage/posts.
 */
const PASSWORD = 'senha123'
const TEST_EMAIL = 'caique@example.com'

// ── Imagens de exemplo ───────────────────────────────────────

/** Um bloco do PNG: tamanho, tipo, dados e o CRC32 do tipo + dados */
function pngChunk(type, data) {
    const length = Buffer.alloc(4)
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)

    length.writeUInt32BE(data.length)
    crc.writeUInt32BE(zlib.crc32(body))

    return Buffer.concat([length, body, crc])
}

/** PNG RGB: colorAt(x, y) devolve [r, g, b] de cada pixel */
function makePng(width, height, colorAt) {
    const rows = Array.from({ length: height }, (_, y) => {
        const pixels = Array.from({ length: width }, (__, x) => colorAt(x, y)).flat()

        // Cada linha começa com o byte do filtro (0 = nenhum)
        return Buffer.from([0, ...pixels])
    })

    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header[8] = 8 // 8 bits por canal
    header[9] = 2 // RGB

    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        pngChunk('IHDR', header),
        pngChunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
        pngChunk('IEND', Buffer.alloc(0))
    ])
}

const mix = (from, to, amount) => from.map((value, index) => Math.round(value + (to[index] - value) * amount))

/** Foto de perfil: degradê na diagonal com o desenho de uma pessoa (cabeça e ombros) em tom claro */
function avatarPng([from, to]) {
    const size = 240
    const light = [250, 248, 245]

    return makePng(size, size, (x, y) => {
        const background = mix(from, to, (x + y) / (size * 2))
        const isHead = (x - 120) ** 2 + (y - 98) ** 2 < 46 ** 2
        const isShoulders = (x - 120) ** 2 / 82 ** 2 + (y - 232) ** 2 / 78 ** 2 < 1

        return (isHead || isShoulders) ? mix(background, light, 0.82) : background
    })
}

/** Imagem de post: céu em degradê, um sol e morros ondulados */
function scenePng({ skyTop, skyBottom, sun, hills }) {
    const width = 720
    const height = 450

    return makePng(width, height, (x, y) => {
        const hillLine = 300 + Math.sin(x / 70) * 26 + Math.sin(x / 23) * 6
        const farHillLine = 250 + Math.sin(x / 110 + 1.5) * 34

        if (y > hillLine) {
            return mix(hills, [20, 20, 30], (y - hillLine) / (height - hillLine) * 0.6)
        }

        if (y > farHillLine) {
            return mix(hills, skyBottom, 0.45)
        }

        const isSun = (x - 520) ** 2 + (y - 150) ** 2 < 52 ** 2

        return isSun ? sun : mix(skyTop, skyBottom, y / 300)
    })
}

const SCENES = [
    { skyTop: [255, 140, 90], skyBottom: [255, 214, 153], sun: [255, 244, 214], hills: [96, 56, 90] },
    { skyTop: [40, 110, 200], skyBottom: [170, 220, 255], sun: [255, 250, 220], hills: [46, 125, 80] },
    { skyTop: [30, 30, 80], skyBottom: [120, 80, 160], sun: [240, 240, 255], hills: [30, 40, 70] },
    { skyTop: [0, 150, 170], skyBottom: [200, 240, 230], sun: [255, 255, 240], hills: [0, 100, 90] },
    { skyTop: [200, 80, 120], skyBottom: [255, 190, 170], sun: [255, 236, 200], hills: [120, 60, 70] }
]

// ── Dados ────────────────────────────────────────────────────

const users = [
    { username: 'caique', profile_name: 'Caique', bio: 'Fotografia de fim de semana e ficção científica nas horas vagas.', is_private: false, avatar: [[255, 138, 101], [255, 64, 129]] },
    { username: 'bruno.lima', profile_name: 'Bruno Lima', bio: 'Café, código e trilhas.', is_private: false, avatar: [[66, 165, 245], [94, 53, 177]] },
    { username: 'carla.mendes', profile_name: 'Carla Mendes', bio: 'Perfil fechado: só amigos e quem eu aceitei.', is_private: true, avatar: [[102, 187, 106], [0, 121, 107]] },
    { username: 'daniel.alves', profile_name: 'Daniel Alves', bio: 'Cozinheiro amador nos fins de semana.', is_private: false, avatar: null },
    { username: 'elisa.rocha', profile_name: 'Elisa Rocha', bio: 'Arquiteta. Desenho prédios e gatos.', is_private: true, avatar: [[255, 202, 40], [239, 108, 0]] },
    { username: 'felipe_costa', profile_name: 'Felipe Costa', bio: null, is_private: false, avatar: null },
    { username: 'gabi.nunes', profile_name: 'Gabriela Nunes', bio: 'Dev front-end e jogadora de tabuleiro.', is_private: false, avatar: [[171, 71, 188], [236, 64, 122]] },
    { username: 'henrique.dias', profile_name: 'Henrique Dias', bio: 'Músico.', is_private: true, avatar: null }
]

// key: para as curtidas, os comentários e as notificações; hours: há quantas horas foi publicado; scene: índice da imagem (ou null)
const posts = [
    { key: 'caique1', author: 'caique', hours: 2, scene: 0, text: 'Saí para fotografar o centro antigo hoje. Luz perfeita no fim da tarde.' },
    { key: 'caique2', author: 'caique', hours: 20, scene: null, text: 'Terminei "Duna" finalmente. Agora entendo o hype.' },
    { key: 'caique3', author: 'caique', hours: 30, scene: 2, text: null },
    { key: 'caique4', author: 'caique', hours: 50, scene: 1, text: 'Testando a câmera nova no parque.' },
    { key: 'caique5', author: 'caique', hours: 70, scene: null, text: 'Quem topa um encontro do grupo de fotografia no sábado?' },
    { key: 'caique6', author: 'caique', hours: 96, scene: null, text: 'Playlist para editar fotos: aceito sugestões.' },
    { key: 'caique7', author: 'caique', hours: 140, scene: null, text: 'Primeiro post por aqui! Oi, pessoal.' },
    { key: 'bruno1', author: 'bruno.lima', hours: 1, scene: null, text: 'Primeiro café do dia e o deploy já passou. Bom sinal.' },
    { key: 'bruno2', author: 'bruno.lima', hours: 6, scene: 1, text: 'Trilha da Pedra Grande hoje cedo. Vista absurda lá de cima.' },
    { key: 'bruno3', author: 'bruno.lima', hours: 12, scene: null, text: 'Alguém indica um livro bom sobre arquitetura de software?' },
    { key: 'bruno4', author: 'bruno.lima', hours: 26, scene: null, text: 'Refatorei aquele módulo de 2019. Saíram 400 linhas e nada quebrou.' },
    { key: 'bruno5', author: 'bruno.lima', hours: 33, scene: 4, text: null },
    { key: 'bruno6', author: 'bruno.lima', hours: 45, scene: null, text: 'Dia de chuva = dia de testar receita de pão.' },
    { key: 'bruno7', author: 'bruno.lima', hours: 60, scene: null, text: 'Voltei a correr. 5 km sem parar, devagar e sempre.' },
    { key: 'bruno8', author: 'bruno.lima', hours: 75, scene: null, text: 'O que vocês usam para anotar ideias? Papel ainda ganha de qualquer app para mim.' },
    { key: 'bruno9', author: 'bruno.lima', hours: 90, scene: 3, text: 'Fim de semana sem tela. Foi difícil, recomendo.' },
    { key: 'bruno10', author: 'bruno.lima', hours: 110, scene: null, text: 'Montando a lista de trilhas para o feriado.' },
    { key: 'bruno11', author: 'bruno.lima', hours: 130, scene: null, text: 'Café coado ou prensa francesa? Debate aberto.' },
    { key: 'bruno12', author: 'bruno.lima', hours: 160, scene: null, text: 'Feliz com o time novo. Gente boa demais.' },
    { key: 'carla1', author: 'carla.mendes', hours: 8, scene: 1, text: 'Acampamento confirmado para o mês que vem.' },
    { key: 'carla2', author: 'carla.mendes', hours: 40, scene: null, text: 'Só para os amigos: fotos da viagem em breve.' },
    { key: 'carla3', author: 'carla.mendes', hours: 100, scene: null, text: 'Lista de equipamentos de trilha atualizada.' },
    { key: 'elisa1', author: 'elisa.rocha', hours: 15, scene: null, text: 'Projeto novo aprovado!' },
    { key: 'elisa2', author: 'elisa.rocha', hours: 80, scene: 2, text: 'Meu gato dormiu em cima da planta baixa de novo.' },
    { key: 'daniel1', author: 'daniel.alves', hours: 4, scene: 0, text: 'Risoto de cogumelos hoje. Ficou bom demais.' },
    { key: 'daniel2', author: 'daniel.alves', hours: 36, scene: null, text: 'Alguém tem receita de pão de queijo que dá certo?' },
    { key: 'daniel3', author: 'daniel.alves', hours: 120, scene: null, text: 'Domingo é dia de lasanha.' },
    { key: 'gabi1', author: 'gabi.nunes', hours: 10, scene: null, text: 'Partida de Catan que durou 4 horas. Ninguém saiu amigo.' },
    { key: 'gabi2', author: 'gabi.nunes', hours: 55, scene: null, text: 'Aprendendo TypeScript genérico. A cabeça fritou, mas foi.' }
]

// [quem segue, quem é seguido, situação, minutos atrás]: em perfil privado o pedido pode estar pendente
// (os minutos batem com as notificações abaixo, para o pedido e o aviso dele mostrarem a mesma hora)
const follows = [
    ['caique', 'bruno.lima', 'accepted', 20000],
    ['caique', 'daniel.alves', 'accepted', 19000],
    ['caique', 'gabi.nunes', 'accepted', 18000],
    ['caique', 'carla.mendes', 'pending', 2000],
    ['caique', 'elisa.rocha', 'accepted', 17000],
    ['bruno.lima', 'caique', 'accepted', 16000],
    ['daniel.alves', 'caique', 'accepted', 15000],
    ['gabi.nunes', 'caique', 'accepted', 14000],
    ['felipe_costa', 'caique', 'accepted', 900],
    ['elisa.rocha', 'caique', 'accepted', 13000],
    ['bruno.lima', 'carla.mendes', 'accepted', 12000],
    ['henrique.dias', 'carla.mendes', 'pending', 2500],
    ['gabi.nunes', 'elisa.rocha', 'pending', 2000]
]

// [quem pediu, quem recebeu, situação, minutos atrás]
const friendships = [
    ['caique', 'bruno.lima', 'accepted', 5500],
    ['daniel.alves', 'caique', 'accepted', 11000],
    ['carla.mendes', 'elisa.rocha', 'accepted', 10000],
    ['henrique.dias', 'caique', 'pending', 200],
    ['gabi.nunes', 'caique', 'pending', 400],
    ['caique', 'felipe_costa', 'pending', 1500]
]

const groups = [
    { owner: 'caique', name: 'Fotografia de rua', description: 'Saídas fotográficas, dicas de luz e as melhores fotos da semana.', members: ['bruno.lima', 'elisa.rocha', 'gabi.nunes'] },
    { owner: 'bruno.lima', name: 'Clube do livro', description: 'Um livro por mês e conversa sem spoiler até o dia combinado.', members: ['caique', 'carla.mendes', 'daniel.alves'] },
    { owner: 'carla.mendes', name: 'Trilhas e acampamentos', description: 'Roteiros, equipamentos e caronas para as próximas trilhas.', members: ['bruno.lima', 'elisa.rocha'] },
    { owner: 'daniel.alves', name: 'Receitas de domingo', description: 'Receitas testadas e aprovadas pela família.', members: ['caique', 'henrique.dias'] },
    { owner: 'gabi.nunes', name: 'Desenvolvimento web', description: 'React, TypeScript, Node e as dúvidas do dia a dia.', members: ['caique', 'bruno.lima', 'felipe_costa'] },
    { owner: 'felipe_costa', name: 'Jogos de tabuleiro', description: 'Partidas, regras e indicação de jogos novos.', members: ['gabi.nunes', 'daniel.alves'] }
]

// [grupo, autor, minutos atrás, texto]
const messages = [
    ['Fotografia de rua', 'caique', 180, 'Bom dia! Alguém vai sair para fotografar no sábado?'],
    ['Fotografia de rua', 'bruno.lima', 170, 'Eu vou! Pensei no centro antigo, perto da estação.'],
    ['Fotografia de rua', 'gabi.nunes', 160, 'Topo também. Que horas?'],
    ['Fotografia de rua', 'caique', 150, 'Umas 16h, para pegar a luz do fim da tarde.'],
    ['Fotografia de rua', 'elisa.rocha', 120, 'Levo o tripé.'],
    ['Clube do livro', 'bruno.lima', 600, 'O livro do mês é "Duna". Conversa no dia 20.'],
    ['Clube do livro', 'caique', 590, 'Acabei de terminar, sem spoiler aqui!'],
    ['Clube do livro', 'carla.mendes', 400, 'Estou na metade ainda.'],
    ['Clube do livro', 'daniel.alves', 300, 'Comecei ontem, vou correr.'],
    ['Desenvolvimento web', 'gabi.nunes', 90, 'Alguém já usou o Vite 8? O build ficou bem mais rápido aqui.'],
    ['Desenvolvimento web', 'felipe_costa', 80, 'Ainda não, estou no 7.'],
    ['Desenvolvimento web', 'caique', 60, 'Uso no trabalho, recomendo.']
]

// [quem curtiu, post]
const likes = [
    ['bruno.lima', 'caique1'], ['bruno.lima', 'caique2'], ['bruno.lima', 'caique4'],
    ['daniel.alves', 'caique1'], ['gabi.nunes', 'caique1'], ['gabi.nunes', 'caique3'], ['elisa.rocha', 'caique4'],
    ['caique', 'bruno2'], ['caique', 'bruno5'], ['caique', 'bruno9'], ['caique', 'daniel1'],
    ['gabi.nunes', 'bruno1'], ['daniel.alves', 'bruno2'], ['bruno.lima', 'carla1'], ['elisa.rocha', 'carla1']
]

// [autor do comentário, post, minutos atrás, texto]
const comments = [
    ['bruno.lima', 'caique1', 100, 'Que luz! Qual lente você usou?'],
    ['caique', 'caique1', 90, 'Uma 35 mm, nada demais.'],
    ['daniel.alves', 'caique1', 80, 'Ficou linda.'],
    ['gabi.nunes', 'caique5', 3000, 'Eu topo!'],
    ['caique', 'bruno2', 300, 'Quero ir na próxima!'],
    ['bruno.lima', 'carla1', 400, 'Já separei a barraca.']
]

// [quem recebe, quem causou, tipo, post (ou null), minutos atrás, lida?]
const notifications = [
    ['caique', 'gabi.nunes', 'post_like', 'caique1', 30, false],
    ['caique', 'daniel.alves', 'post_comment', 'caique1', 80, false],
    ['caique', 'henrique.dias', 'friend_request', null, 200, false],
    ['caique', 'gabi.nunes', 'friend_request', null, 400, false],
    ['caique', 'felipe_costa', 'new_follower', null, 900, false],
    ['caique', 'bruno.lima', 'post_comment', 'caique1', 100, true],
    ['caique', 'bruno.lima', 'post_like', 'caique1', 110, true],
    ['caique', 'bruno.lima', 'friend_accepted', null, 5000, true],
    ['bruno.lima', 'caique', 'post_comment', 'bruno2', 300, false],
    ['bruno.lima', 'caique', 'post_like', 'bruno2', 310, false],
    ['carla.mendes', 'caique', 'follow_request', null, 2000, false],
    ['carla.mendes', 'henrique.dias', 'follow_request', null, 2500, false],
    ['felipe_costa', 'caique', 'friend_request', null, 1500, false]
]

// ── Inserção ─────────────────────────────────────────────────

async function insertReturningId(postgres, sql, params) {
    const result = await postgres.query(sql, params)

    return result.rows[0].id
}

export default async function seed(postgres) {
    const existing = await postgres.query('SELECT 1 FROM users WHERE email = $1', [TEST_EMAIL])

    if (existing.rows.length > 0) {
        console.log('O banco já tem os dados de exemplo: nada a fazer.')
        return
    }

    const userIds = new Map()
    const postIds = new Map()
    const groupIds = new Map()

    for (const user of users) {
        const hashedPassword = await bcrypt.hash(PASSWORD, 10)
        const picture = user.avatar ? await StorageService.saveBuffer('users', avatarPng(user.avatar), '.png') : null

        const id = await insertReturningId(postgres,
            `INSERT INTO users (username, profile_name, email, password, bio, picture, is_private)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id`,
            [user.username, user.profile_name, `${user.username}@example.com`, hashedPassword, user.bio, picture, user.is_private]
        )

        userIds.set(user.username, id)
    }

    console.log(`✓ ${users.length} usuários (senha de todos: ${PASSWORD})`)

    for (const post of posts) {
        const image = (post.scene === null) ? null : await StorageService.saveBuffer('posts', scenePng(SCENES[post.scene]), '.png')

        const id = await insertReturningId(postgres,
            `INSERT INTO posts (user_id, text, image, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(hours => $4), NOW() - make_interval(hours => $4))
             RETURNING id`,
            [userIds.get(post.author), post.text, image, post.hours]
        )

        postIds.set(post.key, id)
    }

    console.log(`✓ ${posts.length} posts`)

    for (const [follower, followed, status, minutes] of follows) {
        await postgres.query(
            `INSERT INTO follows (follower_id, followed_id, status, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(mins => $4), NOW() - make_interval(mins => $4))`,
            [userIds.get(follower), userIds.get(followed), status, minutes]
        )
    }

    for (const [requester, addressee, status, minutes] of friendships) {
        await postgres.query(
            `INSERT INTO friendships (requester_id, addressee_id, status, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(mins => $4), NOW() - make_interval(mins => $4))`,
            [userIds.get(requester), userIds.get(addressee), status, minutes]
        )
    }

    console.log(`✓ ${follows.length} relações de seguir e ${friendships.length} amizades e pedidos`)

    // Um dia entre um grupo e outro: o primeiro da lista é o mais novo (a listagem vem do mais novo para o mais antigo)
    for (const [index, group] of groups.entries()) {
        const ownerId = userIds.get(group.owner)

        const id = await insertReturningId(postgres,
            `INSERT INTO groups (owner_id, name, description, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(days => $4), NOW() - make_interval(days => $4))
             RETURNING id`,
            [ownerId, group.name, group.description, index + 1]
        )

        groupIds.set(group.name, id)

        // Quem cria vira membro; os outros entram pela pivô N×N
        for (const member of [group.owner, ...group.members]) {
            await postgres.query('INSERT INTO group_members (user_id, group_id) VALUES ($1, $2)', [userIds.get(member), id])
        }
    }

    for (const [groupName, author, minutes, text] of messages) {
        await postgres.query(
            `INSERT INTO messages (group_id, user_id, text, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(mins => $4), NOW() - make_interval(mins => $4))`,
            [groupIds.get(groupName), userIds.get(author), text, minutes]
        )
    }

    console.log(`✓ ${groups.length} grupos com membros e ${messages.length} mensagens`)

    for (const [user, post] of likes) {
        await postgres.query('INSERT INTO likes (user_id, post_id) VALUES ($1, $2)', [userIds.get(user), postIds.get(post)])
    }

    for (const [author, post, minutes, text] of comments) {
        await postgres.query(
            `INSERT INTO comments (post_id, user_id, text, created_at, updated_at)
             VALUES ($1, $2, $3, NOW() - make_interval(mins => $4), NOW() - make_interval(mins => $4))`,
            [postIds.get(post), userIds.get(author), text, minutes]
        )
    }

    console.log(`✓ ${likes.length} curtidas e ${comments.length} comentários`)

    for (const [recipient, actor, type, post, minutes, isRead] of notifications) {
        await postgres.query(
            `INSERT INTO notifications (user_id, actor_id, type, post_id, read_at, created_at, updated_at)
             VALUES ($1, $2, $3, $4,
                     CASE WHEN $5::boolean THEN NOW() ELSE NULL END,
                     NOW() - make_interval(mins => $6), NOW() - make_interval(mins => $6))`,
            [userIds.get(recipient), userIds.get(actor), type, post ? postIds.get(post) : null, isRead, minutes]
        )
    }

    console.log(`✓ ${notifications.length} notificações`)
}
