import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { LoginInput, RegisterInput, User } from "../../../entities/user/model/types";
import { ApiError, api, ensureCsrfCookie } from "../../../shared/api/client";
import { getCurrentUser, logIn, logOut, registerAccount } from "../api/authApi";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        await ensureCsrfCookie();
        const currentUser = await getCurrentUser();
        if (active) setUser(currentUser);
      } catch (error) {
        if (active && !(error instanceof ApiError && error.status === 401)) {
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    setUser(await logIn(input));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setUser(await registerAccount(input));
  }, []);

  const logout = useCallback(async () => {
    await api.get<{ csrfToken: string }>("/auth/csrf/");
    await logOut();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, isLoading, login, register, logout }), [user, isLoading, login, register, logout]);
  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
