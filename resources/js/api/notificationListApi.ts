import clientApi from "./_clientApi";
import type { Notification, Paginated, PaginationParams, WithCache } from "../types/api";
import { readCacheHeader } from "../utils/readCacheHeader";

// Minhas notificações, das mais novas para as mais antigas
export async function notificationListApi({ page = 1, limit = 10 }: PaginationParams = {}, signal?: AbortSignal): Promise<WithCache<Paginated<Notification>>> {
  const { data, headers } = await clientApi.get<Paginated<Notification>>("/me/notifications", { params: { page, limit }, signal });

  return { data, cache: readCacheHeader(headers) };
}
