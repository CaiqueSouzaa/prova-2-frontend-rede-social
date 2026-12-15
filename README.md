# Prova 2 · Frontend · UNIFAAT 2026.2

## Grupo

| Integrante | Nome | RA | GitHub | O que fez |
| --- | --- | --- | --- | --- |
| 1 | Caique Pereira de Souza | 6325095 | https://github.com/CaiqueSouzaa | Tudo (Projeto individual) |

## Tema

Rede social: posts com texto e imagem, curtidas, comentários, seguir, amizade, grupos com chat em tempo real, notificações ao vivo e busca de pessoas. Entidades com CRUD completo: usuário, post e grupo. Relação N×N: usuário ↔ grupo, pela tabela pivô `group_members`. Imagem: campo `picture` de `users` (foto de perfil) e campo `image` de `posts`.

## Como rodar (do zero)

```sh
git clone https://github.com/CaiqueSouzaa/prova-2-frontend-rede-social
cd prova-2-frontend-rede-social
cp .env.example .env
docker compose up -d --build
docker compose run --rm nodecommand-container migrate
docker compose run --rm nodecommand-container seed
docker compose run --rm nodecommand-container reindex
```

O `nodecommand-container` já roda `node _command.js`: o nome do Command vem logo depois do nome do container. No `up` ele só mostra a lista de Commands e termina (`Exited (0)`).

Variáveis do `.env` que **precisam ser preenchidas**: nenhuma. Os valores do `.env.example` funcionam em desenvolvimento.

## Endereços

| O que | URL |
| --- | --- |
| Aplicação (Nginx) | http://localhost:8080 |
| Grafana | http://localhost:3002 (usuário `admin`, senha = `GRAFANA_PASSWORD` do `.env`) |
| Painel do RabbitMQ | http://localhost:15672 (usuário `RABBITMQ_USER`, senha `RABBITMQ_PASSWORD` do `.env`) |
| Servidor MCP | http://localhost:3003/mcp |
| HMR do Vite (desenvolvimento) | http://localhost:5172 |

Portas publicadas além do Nginx, todas só em `127.0.0.1` (o próprio computador), porque não têm login próprio ou usam senha de desenvolvimento:

- **3002, 3003 e 15672:** as permitidas pela prova (Grafana, MCP e o painel do RabbitMQ; a porta 5672 do RabbitMQ não sai da `data-network`).
- **5172:** o servidor de HMR do Vite, que o briefing pede num container próprio. Ele está só na `edge-network` e repassa `/api` e `/socket.io` ao Nginx. Não enxerga o banco.

## Usuário de teste

E-mail: `caique@example.com` · Senha: `senha123`

O seed cria 8 usuários com a mesma senha. Para conversar no chat, use também `bruno.lima@example.com`.

## Telas

| View do briefing | Onde | O que mostra |
| --- | --- | --- |
| V1 Login e cadastro | `/login` e `/signup` | grava o cookie `auth_token`; erro no 401 |
| V2 Lista paginada | `/users` | pessoas em tabela, Anterior e Próxima, selo `X-Cache` (também em `/groups` e em `/profile?u=bruno.lima`) |
| V3 Meu perfil | `/me` | formulário controlado, `GET /me` e `PUT /me` |
| V4 Upload de imagem | `/picture` | preview, extensão conferida, a imagem volta como blob |
| V5 Entidade do usuário | `/my-posts` | CRUD dos meus posts |
| V6 Outra entidade | `/groups` | CRUD de grupos |
| V7 Relação N×N | `/my-groups` | caixas de seleção para entrar e sair dos grupos |
| V8 Busca | `/search` | debounce de 300 ms, Elasticsearch |
| V9 Chat da sala | `/chat` | quem está online, mensagens e "está digitando..." |
| Extra | `/notifications` | notificações ao vivo e pedidos pendentes |

## Como provar cada servidor

| Item | Comando ou clique | Resultado esperado |
| --- | --- | --- |
| Redes (fronteira e dados) | `docker network inspect $(docker network ls -q -f name=edge-network) --format '{{range .Containers}}{{println .Name}}{{end}}'` (e o mesmo com `data-network`) | os containers de cada rede, como na tabela de [docs/arquitetura.md](docs/arquitetura.md) |
| Banco escondido | `nc -zv localhost 5432` (no Windows, rode no WSL) | recusa |
| Volume de estáticos | `docker compose down -v && docker compose up -d --build` | o site volta sozinho (o `-v` apaga também o banco: rode `migrate`, `seed` e `reindex` de novo) |
| Fila e worker | `docker compose logs nodeworkersyncelastic-container` e `docker compose logs nodeworkersavemessage-container` | `Job executado: SyncElasticJob` e `Job executado: SaveMessageJob` |
| Job que falha | `docker compose logs nodeworkersavemessage-container` e, no painel do RabbitMQ, a fila `save-message.failed` | 3 tentativas; depois a mensagem fica guardada na fila `.failed`, sem se perder |
| Websocket | o `caique` numa janela e o Bruno numa janela anônima, os dois em **Chat › Fotografia de rua** | a mensagem e o "está digitando..." aparecem na outra janela; "2 online" |
| Notificação ao vivo | com o `caique` em **Notificações**, o Bruno curte um post do `caique` | a notificação entra no topo e o contador do menu sobe, sem recarregar |
| Elasticsearch | **Buscar pessoas** e digitar `bruno` | Bruno Lima, com uma requisição só depois de parar de digitar |
| Cache Redis | o `curl -i` abaixo, duas vezes, ou recarregar **Pessoas** | `X-Cache: MISS` e depois `X-Cache: HIT` |
| MCP | o `curl` do `tools/list` abaixo | as 3 Tools |
| Observabilidade | Grafana › Dashboards › **Rede Social**, depois de usar a aplicação | requisições por rota, erros, acerto do cache e Jobs por minuto |

### Cache Redis

```sh
TOKEN=$(curl -s -X POST http://localhost:8080/api/login -d email=caique@example.com -d password=senha123 | sed -E 's/.*"token":"([^"]+)".*/\1/')
curl -s -i -b "auth_token=$TOKEN" "http://localhost:8080/api/users/bruno.lima/posts?page=1&limit=5" | grep -i "^x-cache"
curl -s -i -b "auth_token=$TOKEN" "http://localhost:8080/api/users/bruno.lima/posts?page=1&limit=5" | grep -i "^x-cache"
```

```text
X-Cache: MISS
X-Cache: HIT
```

### MCP

```sh
curl -s http://localhost:3003/mcp \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

curl -s http://localhost:3003/mcp \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_usuarios","arguments":{"texto":"bruno"}}}'
```

O `tools/list` devolve `buscar_usuarios`, `listar_grupos` e `ultimas_mensagens_do_grupo`. O `tools/call` acima devolve o Bruno Lima (`"total": 1`).

**Pergunta feita à IA** (Claude Code, em 13/12/2026). O servidor foi registrado com:

```sh
claude mcp add --transport http rede-social http://localhost:3003/mcp
```

A pergunta não diz qual Tool usar; a IA escolheu `buscar_usuarios` pela `description`:

```text
> Quem é o Bruno na rede social?

Tool chamada: mcp__rede-social__buscar_usuarios { "texto": "Bruno" }
Resultado:    "total": 1, "username": "bruno.lima", "profile_name": "Bruno Lima"

Resposta da IA:
Na rede social, o Bruno é o Bruno Lima (@bruno.lima). É o único usuário com esse nome.
- Bio: "Café, código e trilhas."
- Perfil: público
- Foto: tem foto de perfil
```

### Os 4 testes das redes

Resultado em 13/12/2026.

**1. `docker network inspect`**

```text
edge-network                      data-network
grafana-container                 elasticsearch-container
nginx-container                   grafana-container
nodemcp-container                 nodemcp-container
nodevitehmr-container             nodeweb-container
nodeweb-container                 nodewebsocket-container
nodewebsocket-container           nodeworkernotification-container
                                  nodeworkersavemessage-container
                                  nodeworkersyncelastic-container
                                  postgres-container
                                  prometheus-container
                                  rabbitmq-container
                                  redis-container
```

O `nodecommand-container` também está na `data-network` enquanto um Command roda. O `nodevitecompiler-container` não está em rede nenhuma.

**2. Do host, as portas dos dados recusam** (no WSL)

```text
$ nc -zv -w 3 localhost 5432; echo "exit $?"
exit 1
$ nc -zv -w 3 localhost 9200; echo "exit $?"
exit 1
$ nc -zv -w 3 localhost 6379; echo "exit $?"
exit 1
$ nc -zv -w 3 localhost 5672; echo "exit $?"
exit 1
```

**3. De dentro do Nginx, o banco não existe**

```text
$ docker compose exec nginx-container nc -zv -w 3 postgres_host 5432
nc: bad address 'postgres_host'
```

**4. De dentro do `nodeweb`, o banco conecta**

```text
$ docker compose exec nodeweb-container nc -zv -w 3 postgres_host 5432
Connection to postgres_host (172.19.0.2) 5432 port [tcp/postgresql] succeeded!
```

## Diagramas

- Modelo de dados: [docs/modelo.md](docs/modelo.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)

## O que não ficou pronto

Nada.
