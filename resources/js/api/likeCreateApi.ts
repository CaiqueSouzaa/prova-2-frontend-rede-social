import clientApi from "./_clientApi";
import type { LikeSummary } from "../types/api";

// Curtir: associa na pivô N×N usuário ↔ post
export async function likeCreateApi(postId: string): Promise<LikeSummary> {
  const { data } = await clientApi.post<LikeSummary>("/me/likes", { post_id: postId });

  return data;
}
