import clientApi from "./_clientApi";
import type { LikeSummary } from "../types/api";

// Descurtir: desassocia na pivô N×N
export async function likeDeleteApi(postId: string): Promise<LikeSummary> {
  const { data } = await clientApi.delete<LikeSummary>(`/me/likes/${postId}`);

  return data;
}
