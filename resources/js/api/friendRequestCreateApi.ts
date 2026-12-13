import clientApi from "./_clientApi";
import type { FollowRelation } from "../types/api";

// Pede amizade: fica pendente até a outra pessoa aceitar
export async function friendRequestCreateApi(username: string): Promise<FollowRelation> {
  const { data } = await clientApi.post<FollowRelation>("/me/friend-requests", { username });

  return data;
}
