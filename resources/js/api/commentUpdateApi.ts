import clientApi from "./_clientApi";
import type { Comment, CommentUpdate } from "../types/api";

// Só o autor edita: comentário de outra pessoa dá 404
export async function commentUpdateApi(id: string, body: CommentUpdate): Promise<Comment> {
  const { data } = await clientApi.put<Comment>(`/me/comments/${id}`, body);

  return data;
}
