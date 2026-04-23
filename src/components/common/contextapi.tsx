import { createContext, useContext, useState, ReactNode } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────

export type UserRole =
  | "super_admin"
  | "agent_network_manager"
  | "finance"
  | "territory_coordinator"
  | "sector_champion"
  | "agent";

export interface UserType {
  id:            string;
  name:          string;
  email:         string;
  phone:         string;
  username:      string;
  role:          UserRole;
  territoryId?:  string;
  sectorId?:     string;
  agentId?:      string;
  isDevMode?:    boolean;
}

interface AuthContextType {
  authToken:      string | null;
  setAuthToken:   (token: string | null) => void;
  pageloading:    boolean;
  setpageloading: (loading: boolean) => void;
  logout:         () => Promise<void>;
  user:           UserType | null;
  setUser:        (user: UserType | null) => void;
}

const Initialload = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ──────────────────────────────────────────────────────────────

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [authToken,   setAuthToken]   = useState<string | null>(() => {
    try { return JSON.parse(localStorage.getItem("token") ?? "null"); } catch { return null; }
  });
  const [user,        setUser]        = useState<UserType | null>(() => {
    try { return JSON.parse(localStorage.getItem("userData") ?? "null"); } catch { return null; }
  });
  const [pageloading, setpageloading] = useState(false);

  const logout = async () => {
    try {
      const token = authToken ?? JSON.parse(localStorage.getItem("token") ?? "null");
      if (token) {
        await fetch("/api/v1/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        }).catch(() => {});
      }
    } finally {
      setUser(null);
      setAuthToken(null);
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userData");
    }
  };

  return (
    <Initialload.Provider value={{ authToken, setAuthToken, logout, pageloading, setpageloading, user, setUser }}>
      {children}
    </Initialload.Provider>
  );
};

// ─── Hook ──────────────────────────────────────────────────────────────────

export const useAuth = () => {
  const context = useContext(Initialload);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

// ─── Role helpers ──────────────────────────────────────────────────────────

export const roleDefaultPath = (role: UserRole, base: string): string => {
  switch (role) {
    case "super_admin":           return `${base}admin/dashboard`;
    case "agent_network_manager": return `${base}network/dashboard`;
    case "finance":               return `${base}finance/dashboard`;
    case "territory_coordinator": return `${base}tc/dashboard`;
    case "sector_champion":       return `${base}sc/dashboard`;
    case "agent":                 return `${base}agent/workspace`;
    default:                      return `${base}agent/workspace`;
  }
};
