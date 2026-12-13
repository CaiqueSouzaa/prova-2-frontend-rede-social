import clientApi from "./_clientApi";

// Exclui a conta e tudo o que é dela
export async function meDeleteApi(): Promise<void> {
  await clientApi.delete("/me");
}
