import clientApi from "./_clientApi";
import type { Post, PostCreate } from "../types/api";

// Texto, imagem ou os dois, em multipart/form-data
export async function postCreateApi({ text, image }: PostCreate): Promise<Post> {
  const form = new FormData();

  if (text !== undefined) form.append("text", text);
  if (image) form.append("image", image);

  const { data } = await clientApi.post<Post>("/me/posts", form);

  return data;
}
