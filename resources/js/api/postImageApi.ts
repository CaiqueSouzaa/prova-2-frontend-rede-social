import clientApi from "./_clientApi";

// A imagem de um post, como Blob (a API confere se eu posso ver os posts do autor)
export async function postImageApi(postId: string, signal?: AbortSignal): Promise<Blob> {
  const { data } = await clientApi.get<Blob>(`/posts/${postId}/image`, { responseType: "blob", signal });

  return data;
}
