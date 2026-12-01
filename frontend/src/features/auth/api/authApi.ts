import type { LoginInput, RegisterInput, User, UserProfileInput } from "../../../entities/user/model/types";
import { api, ensureCsrfCookie } from "../../../shared/api/client";

interface UserResponse {
  user: User;
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get<UserResponse>("/auth/me/");
  return response.user;
}

export async function logIn(input: LoginInput): Promise<User> {
  await ensureCsrfCookie();
  const response = await api.post<UserResponse>("/auth/login/", input);
  return response.user;
}

export async function registerAccount(input: RegisterInput): Promise<User> {
  await ensureCsrfCookie();
  const response = await api.post<UserResponse>("/auth/register/", input);
  return response.user;
}

export async function logOut(): Promise<void> {
  await api.post<{ detail: string }>("/auth/logout/");
}


export async function updateCurrentUser(input: UserProfileInput): Promise<User> {
  const response = await api.patch<UserResponse>("/auth/me/", input);
  return response.user;
}
