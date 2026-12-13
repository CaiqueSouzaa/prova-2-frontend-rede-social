import clientApi from "./_clientApi";
import type { Me } from "../types/api";

// multipart/form-data: o arquivo vai no campo "image", o mesmo que o VerifyImageMiddleware confere
export async function mePictureUploadApi(image: File): Promise<Me> {
  const form = new FormData();
  form.append("image", image);

  const { data } = await clientApi.post<Me>("/me/picture", form);

  return data;
}
