import axios from "axios";
import { clearAuthCookie } from "../utils/authCookie";

// O único cliente HTTP do frontend. O nginx tira o /api e repassa à API.
const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true, // Envia o cookie auth_token automaticamente, sem cabeçalho manual
});

// No login e no cadastro (os dois POST), o 401 é mostrado na própria tela; o GET /users exige token como as outras rotas
const PUBLIC_ROUTES = ["/login", "/users"];

// Todo 401 apaga o cookie e volta ao login.
// GET /me com 404 é o mesmo caso: o token é válido, mas a conta dele não existe mais (foi excluída)
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const isUnauthorized = axios.isAxiosError(error) && error.response?.status === 401;
    const isPublicRoute = axios.isAxiosError(error) && error.config?.method === "post" && PUBLIC_ROUTES.includes(error.config?.url ?? "");
    const isAccountGone = axios.isAxiosError(error) && error.response?.status === 404 && error.config?.url === "/me";

    if ((isUnauthorized && !isPublicRoute) || isAccountGone) {
      clearAuthCookie();
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default apiClient;
