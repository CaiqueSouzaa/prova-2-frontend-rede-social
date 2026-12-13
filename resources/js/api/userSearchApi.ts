import clientApi from "./_clientApi";
import type { Paginated, PaginationParams, User } from "../types/api";

// Busca no Elasticsearch por nome de usuário e nome de perfil (aceita erro de digitação)
export async function userSearchApi(query: string, { page = 1, limit = 10 }: PaginationParams = {}, signal?: AbortSignal): Promise<Paginated<User>> {
  const { data } = await clientApi.get<Paginated<User>>("/search/users", { params: { q: query, page, limit }, signal });

  return data;
}
