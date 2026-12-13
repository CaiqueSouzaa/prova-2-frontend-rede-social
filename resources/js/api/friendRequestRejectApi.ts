import clientApi from "./_clientApi";

export async function friendRequestRejectApi(friendshipId: string): Promise<void> {
  await clientApi.post(`/me/friend-requests/${friendshipId}/reject`);
}
