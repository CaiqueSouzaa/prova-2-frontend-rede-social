import type { CacheStatus } from "../types/api";

/** Lê o cabeçalho X-Cache (HIT ou MISS) das listagens com Redis; outra coisa vira null */
export function readCacheHeader(headers: Record<string, unknown>): CacheStatus | null {
  const value = headers["x-cache"];

  return (value === "HIT" || value === "MISS") ? value : null;
}
