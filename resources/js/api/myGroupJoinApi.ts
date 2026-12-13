import clientApi from "./_clientApi";
import type { JoinResult } from "../types/api";

// Associa: envia o array de ids dos grupos em que quero entrar
export async function myGroupJoinApi(groupIds: string[]): Promise<JoinResult> {
  const { data } = await clientApi.post<JoinResult>("/me/groups", { group_ids: groupIds });

  return data;
}
