import clientApi from "./_clientApi";
import type { ProfileView } from "../types/api";

// O perfil de outra pessoa como eu o vejo: contagens, can_see_posts e a relação comigo
export async function profileGetApi(username: string, signal?: AbortSignal): Promise<ProfileView> {
  const { data } = await clientApi.get<ProfileView>(`/users/${encodeURIComponent(username)}`, { signal });

  return data;
}
