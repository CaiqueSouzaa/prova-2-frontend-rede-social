import clientApi from "./_clientApi";

export async function commentDeleteApi(id: string): Promise<void> {
  await clientApi.delete(`/me/comments/${id}`);
}
