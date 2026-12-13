import clientApi from "./_clientApi";

export async function followRequestRejectApi(followId: string): Promise<void> {
  await clientApi.post(`/me/follow-requests/${followId}/reject`);
}
