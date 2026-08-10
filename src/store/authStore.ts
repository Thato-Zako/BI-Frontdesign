import { create } from "zustand";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  permissions: string[];
  tenant_id: string;
  tenant_name: string;
  tenant_plan: string;
  is_active: boolean;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  setAuth: (
    token: string,
    refreshToken: string,
    user?: AuthUser | null,
  ) => void;
  logout: () => void;
  isAdmin: () => boolean;
}

const parseUser = (): AuthUser | null => {
  const raw = localStorage.getItem("user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem("token") || null,
  refreshToken: localStorage.getItem("refreshToken") || null,
  user: parseUser(),
  setAuth: (token, refreshToken, user = null) => {
    localStorage.setItem("token", token);
    localStorage.setItem("refreshToken", refreshToken);
    const currentUser = user ?? get().user;
    if (currentUser) {
      localStorage.setItem("user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("user");
    }
    set({ token, refreshToken, user: currentUser });
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    set({ token: null, refreshToken: null, user: null });
  },
  isAdmin: () => get().user?.role === "admin",
}));
