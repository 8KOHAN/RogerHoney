export type UserRole = "user" | "admin";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  loves_bees: boolean;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  first_name: string;
  password: string;
  password_confirm: string;
  loves_bees: boolean;
}
