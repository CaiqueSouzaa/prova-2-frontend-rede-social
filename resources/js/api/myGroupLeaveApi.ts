import clientApi from "./_clientApi";

// Desassocia: sai de um grupo (o dono não sai; exclui o grupo)
export async function myGroupLeaveApi(groupId: string): Promise<void> {
  await clientApi.delete(`/me/groups/${groupId}`);
}
