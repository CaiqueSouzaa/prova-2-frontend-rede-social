import clientApi from "./_clientApi";
import type { Notification } from "../types/api";

export async function notificationReadApi(id: string): Promise<Notification> {
  const { data } = await clientApi.put<Notification>(`/me/notifications/${id}/read`);

  return data;
}
