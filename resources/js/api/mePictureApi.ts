import clientApi from "./_clientApi";

// A imagem vem como Blob (o cookie vai junto); a tela mostra com URL.createObjectURL
export async function mePictureApi(signal?: AbortSignal): Promise<Blob> {
  const { data } = await clientApi.get<Blob>("/me/picture", { responseType: "blob", signal });

  return data;
}
