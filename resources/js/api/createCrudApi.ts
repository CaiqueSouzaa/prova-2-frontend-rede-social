import clientApi from "./_clientApi";
import type { Paginated, PaginationParams, WithCache } from "../types/api";
import { readCacheHeader } from "../utils/readCacheHeader";

/**
 * Fábrica genérica: o mesmo código tipado atende qualquer entidade com CRUD em /<recurso>.
 * T é o Model, TCreate e TUpdate são os corpos (derivados do Model com Pick e Partial).
 */
export const createCrudApi = <T extends { id: string }, TCreate, TUpdate>(resource: string) => ({
  list: async ({ page = 1, limit = 10 }: PaginationParams = {}, signal?: AbortSignal): Promise<WithCache<Paginated<T>>> => {
    const { data, headers } = await clientApi.get<Paginated<T>>(`/${resource}`, { params: { page, limit }, signal });

    return { data, cache: readCacheHeader(headers) };
  },

  get: async (id: string, signal?: AbortSignal): Promise<T> => {
    const { data } = await clientApi.get<T>(`/${resource}/${id}`, { signal });

    return data;
  },

  create: async (body: TCreate): Promise<T> => {
    const { data } = await clientApi.post<T>(`/${resource}`, body);

    return data;
  },

  update: async (id: string, body: TUpdate): Promise<T> => {
    const { data } = await clientApi.put<T>(`/${resource}/${id}`, body);

    return data;
  },

  remove: async (id: string): Promise<void> => {
    await clientApi.delete(`/${resource}/${id}`);
  },
});
