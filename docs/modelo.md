# Modelo de dados

Todos os ids são **UUID v4** (aleatórios); nenhum id é sequencial. Todas as tabelas têm `created_at` e `updated_at`.

```mermaid
erDiagram
    users ||--o{ posts : publica
    users ||--o{ comments : escreve
    posts ||--o{ comments : recebe
    users ||--o{ likes : curte
    posts ||--o{ likes : "é curtido"
    users ||--o{ follows : segue
    users ||--o{ follows : "é seguido"
    users ||--o{ friendships : "pede amizade"
    users ||--o{ friendships : "recebe o pedido"
    users ||--o{ groups : "é dono"
    users ||--o{ group_members : participa
    groups ||--o{ group_members : tem
    groups ||--o{ messages : tem
    users ||--o{ messages : envia
    users ||--o{ notifications : recebe
    users ||--o{ notifications : provoca
    posts |o--o{ notifications : "é o assunto"

    users {
        uuid id PK
        string username UK "a-z0-9_. até 45"
        string profile_name "até 45"
        string email UK
        string password "hash bcrypt"
        text bio "pode ser nulo"
        string picture "foto de perfil, pode ser nulo"
        boolean is_private
    }
    posts {
        uuid id PK
        uuid user_id FK
        text text "pode ser nulo"
        string image "imagem do post, pode ser nulo"
    }
    comments {
        uuid id PK
        uuid post_id FK
        uuid user_id FK
        text text
    }
    likes {
        uuid user_id PK, FK
        uuid post_id PK, FK
    }
    follows {
        uuid id PK
        uuid follower_id FK
        uuid followed_id FK
        string status "pending ou accepted"
    }
    friendships {
        uuid id PK
        uuid requester_id FK
        uuid addressee_id FK
        string status "pending ou accepted"
    }
    groups {
        uuid id PK
        uuid owner_id FK
        string name
        text description
    }
    group_members {
        uuid user_id PK, FK
        uuid group_id PK, FK
    }
    messages {
        uuid id PK
        uuid group_id FK
        uuid user_id FK
        text text
    }
    notifications {
        uuid id PK
        uuid user_id FK "quem recebe"
        uuid actor_id FK "quem provocou"
        string type
        uuid post_id FK "pode ser nulo"
        timestamp read_at "nulo enquanto não lida"
    }
```

## O que o diagrama mostra

| Item | Onde |
| --- | --- |
| Entidades com CRUD completo | `users`, `posts` e `groups` |
| Relação 1×N | `users` → `posts`, pela chave estrangeira `posts.user_id` |
| Relação N×N com tabela pivô | `users` ↔ `groups`, pela pivô `group_members`; também `users` ↔ `posts`, pela pivô `likes` |
| Campos de imagem | `users.picture` (foto de perfil) e `posts.image` (imagem do post) |
| Outras relações | `follows` e `friendships` ligam usuário a usuário, com `status`; `comments`, `messages` e `notifications` |

Um post nunca tem `text` e `image` nulos ao mesmo tempo.
