import clientApi from "./_clientApi";
import type { Post, PostUpdate } from "../types/api";

// Edita um post meu: texto, imagem nova ou tirar a imagem (remove_image)
export async function postUpdateApi(id: string, { text, image, remove_image }: PostUpdate): Promise<Post> {
  const form = new FormData();

  if (text !== undefined) form.append("text", text);
  if (image) form.append("image", image);
  if (remove_image) form.append("remove_image", "true");

  const { data } = await clientApi.put<Post>(`/me/posts/${id}`, form);

  return data;
}
