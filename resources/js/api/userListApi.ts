import clientApi from "./_clientApi";
import type { Paginated, PaginationParams, User, WithCache } from "../types/api";
import { readCacheHeader } from "../utils/readCacheHeader";

// Todas as pessoas da rede, paginadas, com o selo do Redis (X-Cache: HIT ou MISS)
export async function userListApi({ page = 1, limit = 10 }: PaginationParams = {}, signal?: AbortSignal): Promise<WithCache<Paginated<User>>> {
  const { data, headers } = await clientApi.get<Paginated<User>>("/users", { params: { page, limit }, signal });

  return { data, cache: readCacheHeader(headers) };
}
