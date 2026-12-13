import clientApi from "./_clientApi";
import type { FollowRelation } from "../types/api";

export async function followRequestAcceptApi(followId: string): Promise<FollowRelation> {
  const { data } = await clientApi.post<FollowRelation>(`/me/follow-requests/${followId}/accept`);

  return data;
}
