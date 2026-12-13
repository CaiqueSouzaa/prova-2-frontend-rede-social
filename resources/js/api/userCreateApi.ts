import clientApi from "./_clientApi";
import type { User, UserCreate } from "../types/api";

// Cadastro público (sem token): a API devolve o usuário criado, sem a senha
export async function userCreateApi({ username, profile_name, email, password }: UserCreate): Promise<User> {
  const body = new URLSearchParams({ username, profile_name, email, password });
  const { data } = await clientApi.post<User>("/users", body);

  return data;
}
