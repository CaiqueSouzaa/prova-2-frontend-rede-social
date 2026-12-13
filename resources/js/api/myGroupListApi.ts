import clientApi from "./_clientApi";
import type { Group } from "../types/api";

// Os grupos de que participo (a N×N do lado do usuário)
export async function myGroupListApi(signal?: AbortSignal): Promise<Group[]> {
  const { data } = await clientApi.get<Group[]>("/me/groups", { signal });

  return data;
}
