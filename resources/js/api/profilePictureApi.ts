import clientApi from "./_clientApi";

// A foto de qualquer pessoa (aparece até em perfil privado), como Blob
export async function profilePictureApi(username: string, signal?: AbortSignal): Promise<Blob> {
  const { data } = await clientApi.get<Blob>(`/users/${encodeURIComponent(username)}/picture`, { responseType: "blob", signal });

  return data;
}
