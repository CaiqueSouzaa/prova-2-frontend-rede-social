import clientApi from "./_clientApi";
import type { Comment, Paginated, PaginationParams } from "../types/api";

// Comentários de um post, do mais antigo para o mais novo
export async function commentListApi(postId: string, { page = 1, limit = 20 }: PaginationParams = {}, signal?: AbortSignal): Promise<Paginated<Comment>> {
  const { data } = await clientApi.get<Paginated<Comment>>(`/posts/${postId}/comments`, { params: { page, limit }, signal });

  return data;
}
