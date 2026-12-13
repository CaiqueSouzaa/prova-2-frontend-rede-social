import clientApi from "./_clientApi";
import type { Me } from "../types/api";

// API Contextual: quem sou eu vem do token (cookie), nunca de um id na URL
export async function meGetApi(signal?: AbortSignal): Promise<Me> {
  const { data } = await clientApi.get<Me>("/me", { signal });

  return data;
}
