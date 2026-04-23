import type { UserRole, UserType } from "../components/common/contextapi";

// ─── Storage key ─────────────────────────────────────────────────────────────
const USERS_KEY = "ddin_users";

// ─── Hardcoded user definitions ──────────────────────────────────────────────
interface LocalUser {
  id:          string;
  name:        string;
  username:    string;
  password:    string;
  role:        UserRole;
  territoryId?: string;
  sectorId?:   string;
  agentId?:    string;
}

const HARDCODED_USERS: LocalUser[] = [
  {
    id:       "usr-001",
    name:     "Leo Eustach",
    username: "leo",
    password: "12345",
    role:     "super_admin",
  },
  {
    id:       "usr-002",
    name:     "Riziki",
    username: "riziki",
    password: "12345",
    role:     "agent_network_manager",
  },
  {
    id:       "usr-003",
    name:     "Jackson",
    username: "jackson",
    password: "12345",
    role:     "finance",
  },
  {
    id:          "usr-004",
    name:        "Peter",
    username:    "peter",
    password:    "12345",
    role:        "territory_coordinator",
    territoryId: "TER-01",
  },
  {
    id:       "usr-005",
    name:     "There",
    username: "there",
    password: "12345",
    role:     "sector_champion",
    sectorId: "SEC-01",
  },
  {
    id:      "usr-006",
    name:    "Mary Uwiringiye",
    username:"mary",
    password:"12345",
    role:    "agent",
    agentId: "AGT-001",
  },
];

// ─── Seed once on first load ──────────────────────────────────────────────────
export const seedUsers = (): void => {
  if (localStorage.getItem(USERS_KEY)) return;
  localStorage.setItem(USERS_KEY, JSON.stringify(HARDCODED_USERS));
};

// ─── Authenticate ─────────────────────────────────────────────────────────────
export const authenticateUser = (
  username: string,
  password: string,
): UserType | null => {
  const raw = localStorage.getItem(USERS_KEY);
  const users: LocalUser[] = raw ? JSON.parse(raw) : HARDCODED_USERS;

  const found = users.find(
    u =>
      u.username.toLowerCase() === username.trim().toLowerCase() &&
      u.password === password,
  );

  if (!found) return null;

  return {
    id:          found.id,
    name:        found.name,
    email:       `${found.username}@ddin.local`,
    phone:       "",
    username:    found.username,
    role:        found.role,
    territoryId: found.territoryId,
    sectorId:    found.sectorId,
    agentId:     found.agentId,
  };
};
