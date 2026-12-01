export type UserRole = "user" | "admin";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  loves_bees: boolean;
  can_comment: boolean;
  avatar_background: AvatarBackground;
  avatar_letter: string;
}

export type AvatarBackground = "honey" | "forest" | "ocean" | "plum" | "rose" | "slate";

export interface UserProfileInput {
  email: string;
  first_name: string;
  avatar_background: AvatarBackground;
  avatar_letter: string;
}

export interface CommentPermissionUser {
  id: number;
  username: string;
  first_name: string;
  display_name: string;
  can_comment: boolean;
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
