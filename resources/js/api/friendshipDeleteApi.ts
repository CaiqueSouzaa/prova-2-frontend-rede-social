import clientApi from "./_clientApi";

// Desfazer a amizade ou cancelar o pedido que eu enviei: o id é da relação
export async function friendshipDeleteApi(friendshipId: string): Promise<void> {
  await clientApi.delete(`/me/friendships/${friendshipId}`);
}
