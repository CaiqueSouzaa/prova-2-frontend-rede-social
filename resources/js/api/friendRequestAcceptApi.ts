import clientApi from "./_clientApi";
import type { FollowRelation } from "../types/api";

export async function friendRequestAcceptApi(friendshipId: string): Promise<FollowRelation> {
  const { data } = await clientApi.post<FollowRelation>(`/me/friend-requests/${friendshipId}/accept`);

  return data;
}
