import clientApi from "./_clientApi";
import type { Me, MeUpdate } from "../types/api";

export async function meUpdateApi(body: MeUpdate): Promise<Me> {
  const { data } = await clientApi.put<Me>("/me", body);

  return data;
}
