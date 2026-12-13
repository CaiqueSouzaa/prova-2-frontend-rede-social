import clientApi from "./_clientApi";

export async function postDeleteApi(id: string): Promise<void> {
  await clientApi.delete(`/me/posts/${id}`);
}
