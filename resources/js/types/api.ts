/**
 * Tipos e generics compartilhados por todas as chamadas de API.
 * Cada tipo é o que a API REALMENTE devolve: campo que pode ser nulo é T | null.
 * Todo id é string: a API só usa UUID, nunca um número sequencial.
 */

// ── Entidades ────────────────────────────────────────────────

/** Dados públicos de uma pessoa (perfis, busca, pedidos): nunca o e-mail nem a senha */
export interface User {
  id: string;
  username: string;
  profile_name: string;
  bio: string | null;
  picture: string | null;
  is_private: boolean;
}

/** GET /me: o próprio usuário, o único lugar em que o e-mail aparece */
export interface Me extends User {
  email: string;
  created_at: string;
  updated_at: string;
}

/** Quem escreveu um post ou comentário, ou quem causou uma notificação */
export type Author = Pick<User, "id" | "username" | "profile_name" | "picture">;

/** Dono de um grupo e autor de mensagem do chat: sem foto */
export type Member = Pick<User, "id" | "username" | "profile_name">;

/** Entidade do usuário (1×N): texto, imagem ou os dois */
export interface Post {
  id: string;
  user_id: string;
  text: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
  likes_count: number;
  comments_count: number;
  author: Author;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  text: string;
  created_at: string;
  updated_at: string;
  author: Author;
}

/** Terceira entidade: tem CRUD próprio e a N×N com o usuário (group_members) */
export interface Group {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  members_count: number;
  owner: Member;
}

/** Mensagem do chat já gravada pelo SaveMessageJob (histórico) */
export interface Message {
  id: string;
  group_id: string;
  user_id: string;
  text: string;
  created_at: string;
  updated_at: string;
  author: Member;
}

// ── Relações ─────────────────────────────────────────────────

export type RelationStatus = "pending" | "accepted";

/** A relação de seguir vista por quem visita o perfil; o id serve para cancelar ou deixar de seguir */
export interface FollowRelation {
  id: string;
  status: RelationStatus;
}

/** A amizade vista por quem visita: is_requester diz se fui eu que pedi */
export interface FriendshipRelation extends FollowRelation {
  is_requester: boolean;
}

/** GET /users/:username: o perfil, as contagens e a relação de quem vê com a pessoa */
export interface ProfileView {
  user: User;
  is_me: boolean;
  can_see_posts: boolean;
  followers_count: number;
  following_count: number;
  friends_count: number;
  posts_count: number;
  follow: FollowRelation | null;
  friendship: FriendshipRelation | null;
}

/** GET /me/follow-requests: pedidos para seguir que eu recebi */
export interface FollowRequest {
  id: string;
  follower_id: string;
  followed_id: string;
  status: RelationStatus;
  created_at: string;
  updated_at: string;
  follower: User;
}

/** GET /me/friend-requests: pedidos de amizade que eu recebi */
export interface FriendRequest {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: RelationStatus;
  created_at: string;
  updated_at: string;
  requester: User;
}

// ── Notificações (união discriminada por "type") ────────────

interface NotificationBase {
  id: string;
  user_id: string;
  actor_id: string;
  read_at: string | null;
  created_at: string;
  updated_at: string;
  actor: Author;
}

/** Curtida e comentário: sempre apontam para um post */
export interface PostNotification extends NotificationBase {
  type: "post_like" | "post_comment";
  post_id: string;
}

/** Seguir e amizade: não têm post */
export interface RelationNotification extends NotificationBase {
  type: "new_follower" | "follow_request" | "follow_accepted" | "friend_request" | "friend_accepted";
  post_id: null;
}

export type Notification = PostNotification | RelationNotification;

export type NotificationType = Notification["type"];

// ── Corpos de criação e edição (derivados dos Models, nunca reescritos) ──

export type LoginBody = Pick<Me, "email"> & { password: string };

export type UserCreate = Pick<User, "username" | "profile_name"> & LoginBody;

export type MeUpdate = Partial<Pick<User, "username" | "profile_name" | "bio" | "is_private">>;

/** O post vai em multipart/form-data: o texto do Model e o arquivo da imagem */
export type PostCreate = Partial<Record<"text", NonNullable<Post["text"]>>> & { image?: File };

export type PostUpdate = PostCreate & { remove_image?: boolean };

export type CommentCreate = Pick<Comment, "text">;

export type CommentUpdate = CommentCreate;

export type GroupCreate = Pick<Group, "name" | "description">;

export type GroupUpdate = Partial<GroupCreate>;

// ── Respostas que não são entidade ───────────────────────────

export interface LoginResponse {
  token: string;
  max_age: number;
}

export interface LikeSummary {
  post_id: string;
  is_liked: boolean;
  likes_count: number;
}

/** POST /me/groups: os ids que entraram agora e os que eu já participava */
export interface JoinResult {
  added: string[];
  existing: string[];
}

export interface UnreadCount {
  count: number;
}

// ── Generics para respostas de API ──────────────────────────

/**
 * Formato padrão de listagem paginada usado pelo backend.
 * T é o tipo do item da lista; next é a próxima página, ou null quando acabou.
 *
 * Ex: Paginated<Post> → { data: Post[], page, limit, total, next }
 */
export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  next: number | null;
}

/** Parâmetros aceitos por qualquer endpoint de listagem paginada. */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

/** O cabeçalho X-Cache das listagens com Redis */
export type CacheStatus = "HIT" | "MISS";

/** Resposta com o selo do cache: null quando a rota não usa cache */
export interface WithCache<T> {
  data: T;
  cache: CacheStatus | null;
}
