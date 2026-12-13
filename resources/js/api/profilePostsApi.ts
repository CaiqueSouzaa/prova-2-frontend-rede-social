import clientApi from "./_clientApi";
import type { Paginated, PaginationParams, Post, WithCache } from "../types/api";
import { readCacheHeader } from "../utils/readCacheHeader";

// Posts de uma pessoa, paginados, com o selo do Redis (X-Cache: HIT ou MISS)
export async function profilePostsApi(
  username: string,
  { page = 1, limit = 10 }: PaginationParams = {},
  signal?: AbortSignal
): Promise<WithCache<Paginated<Post>>> {
  const { data, headers } = await clientApi.get<Paginated<Post>>(`/users/${encodeURIComponent(username)}/posts`, {
    params: { page, limit },
    signal,
  });

  return { data, cache: readCacheHeader(headers) };
}
