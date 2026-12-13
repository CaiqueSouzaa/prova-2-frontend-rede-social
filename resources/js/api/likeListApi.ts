import clientApi from "./_clientApi";

// Quais destes posts eu curti (fica fora do cache: a curtida é de cada pessoa)
export async function likeListApi(postIds: string[], signal?: AbortSignal): Promise<string[]> {
  if (postIds.length === 0) return [];

  const { data } = await clientApi.get<{ post_ids: string[] }>("/me/likes", {
    params: { post_ids: postIds.join(",") },
    signal,
  });

  return data.post_ids;
}
