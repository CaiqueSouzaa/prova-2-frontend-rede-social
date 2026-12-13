import clientApi from "./_clientApi";

// Deixar de seguir ou cancelar o pedido: o id é da relação, nunca de um usuário
export async function followDeleteApi(followId: string): Promise<void> {
  await clientApi.delete(`/me/following/${followId}`);
}
