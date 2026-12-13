import clientApi from "./_clientApi";
import type { Message } from "../types/api";

// Histórico do chat: as últimas mensagens, da mais antiga para a mais nova (só para membros)
export async function groupMessageListApi(groupId: string, limit = 50, signal?: AbortSignal): Promise<Message[]> {
  const { data } = await clientApi.get<Message[]>(`/groups/${groupId}/messages`, { params: { limit }, signal });

  return data;
}
