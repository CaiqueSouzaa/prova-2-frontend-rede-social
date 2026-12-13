import clientApi from "./_clientApi";
import type { UnreadCount } from "../types/api";

// O contador do Header
export async function notificationUnreadApi(signal?: AbortSignal): Promise<UnreadCount> {
  const { data } = await clientApi.get<UnreadCount>("/me/notifications/unread-count", { signal });

  return data;
}
