import clientApi from "./_clientApi";
import type { Paginated, PaginationParams, Post, WithCache } from "../types/api";
import { readCacheHeader } from "../utils/readCacheHeader";

// Meus posts: o autor vem do token
export async function myPostListApi({ page = 1, limit = 10 }: PaginationParams = {}, signal?: AbortSignal): Promise<WithCache<Paginated<Post>>> {
  const { data, headers } = await clientApi.get<Paginated<Post>>("/me/posts", { params: { page, limit }, signal });

  return { data, cache: readCacheHeader(headers) };
}
