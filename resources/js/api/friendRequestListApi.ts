import clientApi from "./_clientApi";
import type { FriendRequest } from "../types/api";

export async function friendRequestListApi(signal?: AbortSignal): Promise<FriendRequest[]> {
  const { data } = await clientApi.get<FriendRequest[]>("/me/friend-requests", { signal });

  return data;
}
