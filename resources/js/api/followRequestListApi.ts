import clientApi from "./_clientApi";
import type { FollowRequest } from "../types/api";

export async function followRequestListApi(signal?: AbortSignal): Promise<FollowRequest[]> {
  const { data } = await clientApi.get<FollowRequest[]>("/me/follow-requests", { signal });

  return data;
}
