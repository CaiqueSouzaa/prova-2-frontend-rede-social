# Arquitetura

Tudo sobe com `docker compose up -d --build`. O compose tem 16 serviços (15 ficam rodando; o `nodecommand` é efêmero: no `up` só mostra a lista de Commands e termina, e trabalha quando chamado), em duas redes, e 5 entrypoints Node, cada um com a sua unidade de execução.

## Containers, redes e portas

```mermaid
flowchart LR
    browser(["Navegador"])
    harness(["Harness de IA<br/>(Claude, Cursor...)"])

    subgraph semrede["sem rede (network_mode: none)"]
        compiler["nodevitecompiler-container<br/>vite build --watch"]
    end

    pub[("public-volume<br/>HTML, JS e CSS gerados")]

    subgraph edge["edge-network (fronteira)"]
        nginx["nginx-container<br/>serve o public-volume<br/>/api → nodeweb · /socket.io → nodewebsocket"]
        hmr["nodevitehmr-container<br/>HMR do Vite (desenvolvimento)"]
    end

    subgraph ponte["edge-network + data-network (pontes)"]
        web["nodeweb-container<br/><b>_web.js</b> → Controllers e Middlewares"]
        ws["nodewebsocket-container<br/><b>_websocket.js</b> → Events"]
        mcp["nodemcp-container<br/><b>_mcp.js</b> → Tools"]
        grafana["grafana-container<br/>painel Rede Social"]
    end

    subgraph data["data-network (dados)"]
        cmd["nodecommand-container<br/><b>_command.js</b> → Commands<br/>migrate, seed e reindex · docker compose run"]
        wsave["nodeworkersavemessage-container<br/><b>_worker.js</b> --queue save-message<br/>→ SaveMessageJob"]
        wsync["nodeworkersyncelastic-container<br/><b>_worker.js</b> --queue sync-elastic<br/>→ SyncElasticJob"]
        wnot["nodeworkernotification-container<br/><b>_worker.js</b> --queue notification<br/>→ SendNotificationJob"]
        pg[("postgres-container")]
        es[("elasticsearch-container<br/>índice users")]
        mq[("rabbitmq-container<br/>3 filas, as .failed de cada uma<br/>e o exchange notifications")]
        redis[("redis-container<br/>cache e presença")]
        prom["prometheus-container"]
    end

    browser -->|":8080"| nginx
    browser -->|":5172"| hmr
    browser -->|":3002"| grafana
    browser -->|":15672 (painel)"| mq
    harness -->|":3003/mcp"| mcp

    compiler -->|escreve| pub
    pub -->|lê| nginx
    hmr -->|"/api e /socket.io"| nginx
    nginx --> web
    nginx --> ws

    web --> pg
    web --> redis
    web -->|despacha Jobs| mq
    ws --> pg
    ws --> redis
    ws <-->|"exchange e fila save-message"| mq
    mcp --> pg
    mcp --> es
    cmd --> pg
    cmd -->|"reindex despacha Jobs"| mq

    mq --> wsave --> pg
    mq --> wsync
    wsync --> pg
    wsync --> es
    mq --> wnot
    wnot --> pg
    wnot -->|publica no exchange| mq

    prom -->|"/metrics a cada 5 s"| web
    prom -->|"/metrics a cada 5 s"| ws
    grafana -->|consulta| prom
```

### Os 5 entrypoints

| Entrypoint | Container | Unidade de execução | Onde ficam |
| --- | --- | --- | --- |
| `_web.js` | `nodeweb-container` | Controllers (e Middlewares) | `app/Http/` |
| `_websocket.js` | `nodewebsocket-container` | Events (`chat:join`, `chat:message`, `chat:typing`) | `app/Events/` |
| `_worker.js` | um container por fila: `save-message`, `sync-elastic` e `notification` | Jobs (`SaveMessageJob`, `SyncElasticJob`, `SendNotificationJob`) | `app/Jobs/` |
| `_command.js` | `nodecommand-container` (efêmero, `docker compose run --rm`) | Commands (`migrate`, `migrate:rollback`, `seed`, `reindex`) | `app/Commands/` |
| `_mcp.js` | `nodemcp-container` | Tools (`buscar_usuarios`, `listar_grupos`, `ultimas_mensagens_do_grupo`) | `app/Tools/` |

As quatro unidades usam os mesmos Services de `app/Services/`.

### As duas redes

| Rede | Containers |
| --- | --- |
| `edge-network` (fronteira) | `nginx`, `nodevitehmr`, `nodeweb`, `nodewebsocket`, `nodemcp`, `grafana` |
| `data-network` (dados) | `nodeweb`, `nodewebsocket`, `nodemcp`, `grafana`, `nodecommand`, os 3 workers, `postgres`, `elasticsearch`, `rabbitmq`, `redis`, `prometheus` |
| nenhuma | `nodevitecompiler` (só compila e escreve no `public-volume`) |

O Nginx não está na `data-network`, então não alcança o banco. Quem liga as duas redes são o `nodeweb`, o `nodewebsocket`, o `nodemcp` e o `grafana`.

### Portas publicadas

| Porta no host | Container | Para quê |
| --- | --- | --- |
| 8080 | `nginx` | a aplicação: páginas, `/api` e `/socket.io` |
| 3002 | `grafana` | os painéis |
| 3003 | `nodemcp` | o servidor MCP (`/mcp`) |
| 15672 | `rabbitmq` | só o painel de gerenciamento; a 5672 fica na `data-network` |
| 5172 | `nodevitehmr` | o servidor de HMR do Vite, para desenvolvimento |

Só a 8080 escuta em todas as interfaces. A 3002, a 3003, a 15672 e a 5172 escutam só em `127.0.0.1` (o próprio computador). Postgres, Elasticsearch, Redis, a porta 5672 do RabbitMQ e o Prometheus não têm porta publicada.

## Caminho de uma mensagem do chat

```mermaid
sequenceDiagram
    autonumber
    participant A as Navegador de quem envia
    participant N as nginx
    participant W as nodewebsocket<br/>(ChatMessageEvent)
    participant X as exchange notifications<br/>(fanout)
    participant F as fila dinâmica<br/>de cada nodewebsocket
    participant B as Navegadores da sala group:id
    participant Q as fila save-message
    participant K as nodeworkersavemessage<br/>(SaveMessageJob)
    participant P as postgres

    A->>N: chat:message { groupId, text } pelo /socket.io
    N->>W: repassa a conexão websocket
    W->>X: publica chat:message (room = group:id, sentAt)
    X->>F: uma cópia para a fila de cada servidor websocket
    F->>B: cada servidor entrega às suas conexões da sala
    W->>Q: despacha SaveMessageJob { groupId, userId, text, sentAt }
    Q->>K: o worker consome a fila
    K->>P: INSERT em messages (created_at = sentAt)
```

O Event não grava no banco nem entrega a mensagem direto: publica no exchange e despacha o Job. As notificações seguem o mesmo caminho de volta. A API despacha o `SendNotificationJob` na fila `notification`; o worker grava a notificação e publica `notification:new` no exchange; cada `nodewebsocket` entrega à sala `user:<id>` de quem recebe.

### Quem sai do grupo para de ouvir o chat

`DELETE /me/groups/:id` desfaz a N×N e publica `chat:left` no exchange. Cada `nodewebsocket` avisa as conexões da pessoa e as tira da sala `group:<id>` na hora, mesmo que o chat esteja aberto em outra aba. Excluir o grupo esvazia a sala, e excluir a conta fecha as conexões da pessoa.

### Job que falha

O worker tenta o Job até 3 vezes, com 2 segundos entre elas. Se continuar falhando, a mensagem vai para a fila `<fila>.failed` (por exemplo, `save-message.failed`), onde fica guardada para análise no painel do RabbitMQ.

### Ordem de subida

Postgres, RabbitMQ e Elasticsearch têm `healthcheck`, e quem depende deles só sobe com `condition: service_healthy`. Se um processo Node cair, o `nodemon --exitcrash` termina o container e o `restart: unless-stopped` sobe outro. O mesmo vale se o RabbitMQ reiniciar: quem perde a conexão termina e volta com canais e assinaturas novos.
