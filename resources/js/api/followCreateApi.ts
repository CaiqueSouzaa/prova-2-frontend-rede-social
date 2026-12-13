import clientApi from "./_clientApi";
import type { FollowRelation } from "../types/api";

// Perfil público: segue na hora (accepted); perfil privado: vira pedido (pending)
export async function followCreateApi(username: string): Promise<FollowRelation> {
  const { data } = await clientApi.post<FollowRelation>("/me/following", { username });

  return data;
}
