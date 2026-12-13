import clientApi from "./_clientApi";
import type { Comment, CommentCreate } from "../types/api";

export async function commentCreateApi(postId: string, body: CommentCreate): Promise<Comment> {
  const { data } = await clientApi.post<Comment>(`/posts/${postId}/comments`, body);

  return data;
}
