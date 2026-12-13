import clientApi from "./_clientApi";
import type { LoginBody, LoginResponse } from "../types/api";

// application/x-www-form-urlencoded: o corpo vai como URLSearchParams
export async function loginApi({ email, password }: LoginBody): Promise<LoginResponse> {
  const { data } = await clientApi.post<LoginResponse>("/login", new URLSearchParams({ email, password }));

  return data;
}
