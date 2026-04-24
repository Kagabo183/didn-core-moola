/**
 * DEMO STORE
 * Global state for the Agent Network platform.
 * Simulates backend data when APIs are unavailable.
 * All state changes propagate instantly across pages.
 */
import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  useCallback,
  useEffect,
} from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type AgentStatus = "active" | "inactive" | "suspended";
export type TxType =
  | "cash_in"
  | "cash_out"
  | "float_purchase"
  | "float_loan"
  | "float_distribution";
export type TxStatus = "completed" | "pending" | "failed";

export interface DemoAgent {
  id: string;
  name: string;
  phone: string;
  status: AgentStatus;
  floatBalance: number;
  totalVolume: number;
  txCount: number;
  joinDate: string;
  lastActive: string;
  sectorId: string;
  territoryId: string;
}

export interface DemoSector {
  id: string;
  name: string;
  championName: string;
  territoryId: string;
}

export interface DemoTerritory {
  id: string;
  name: string;
  coordinatorName: string;
}

export interface DemoTransaction {
  id: string;
  agentId: string;
  agentName: string;
  sectorId: string;
  territoryId: string;
  type: TxType;
  amount: number;
  status: TxStatus;
  date: string;
  description: string;
  actorRole?: string;
}

export interface DemoState {
  territories:  DemoTerritory[];
  sectors:      DemoSector[];
  agents:       DemoAgent[];
  transactions: DemoTransaction[];
  trustBalance: number;
}

// ─── Actions ─────────────────────────────────────────────────────────────────

export interface NewAgentPayload {
  name:        string;
  phone:       string;
  sectorId:    string;
  territoryId: string;
}

type Action =
  | { type: "BUY_FLOAT"; agentId: string; amount: number }
  | { type: "DISTRIBUTE_FLOAT"; fromId: string; toId: string; amount: number }
  | { type: "ADD_TRANSACTION"; tx: Omit<DemoTransaction, "id"> }
  | { type: "UPDATE_AGENT_STATUS"; agentId: string; status: AgentStatus }
  | { type: "ADD_AGENT"; payload: NewAgentPayload }
  | { type: "TRUST_TOPUP"; amount: number }
  | { type: "TRUST_DEDUCT"; amount: number }
  | { type: "RESET" };

// ─── Initial Data ─────────────────────────────────────────────────────────────

const TERRITORIES: DemoTerritory[] = [
  { id: "TER-01", name: "Kigali Province",   coordinatorName: "Olivier Nkurunziza" },
  { id: "TER-02", name: "Northern Province",  coordinatorName: "Vestine Mukamana"   },
  { id: "TER-03", name: "Western Province",   coordinatorName: "Janvier Habimana"   },
];

const SECTORS: DemoSector[] = [
  { id: "SEC-01", name: "Gasabo",      championName: "Claver Irakoze",    territoryId: "TER-01" },
  { id: "SEC-02", name: "Nyarugenge",  championName: "Solange Uwineza",   territoryId: "TER-01" },
  { id: "SEC-03", name: "Kicukiro",    championName: "Pascal Nsabimana",  territoryId: "TER-01" },
  { id: "SEC-04", name: "Musanze",     championName: "Beatrice Ingabire", territoryId: "TER-02" },
  { id: "SEC-05", name: "Burera",      championName: "Eric Nshimiyimana", territoryId: "TER-02" },
  { id: "SEC-06", name: "Gicumbi",     championName: "Annette Uwase",     territoryId: "TER-02" },
  { id: "SEC-07", name: "Rubavu",      championName: "Fabrice Ndayisaba", territoryId: "TER-03" },
  { id: "SEC-08", name: "Rusizi",      championName: "Josephine Mukiza",  territoryId: "TER-03" },
  { id: "SEC-09", name: "Karongi",     championName: "Thierry Bizimana",  territoryId: "TER-03" },
];

const AGENTS_SEED: Omit<DemoAgent, "totalVolume" | "txCount">[] = [
  { id:"AGT-001", name:"Jean Bosco Niyonzima",   phone:"+250 788 001 001", status:"active",    floatBalance:120000, joinDate:"2024-01-15", lastActive:"Today",    sectorId:"SEC-01", territoryId:"TER-01" },
  { id:"AGT-002", name:"Marie Claire Uwimana",    phone:"+250 788 001 002", status:"active",    floatBalance:85000,  joinDate:"2024-02-10", lastActive:"Today",    sectorId:"SEC-01", territoryId:"TER-01" },
  { id:"AGT-003", name:"Eric Ndayishimiye",       phone:"+250 788 001 003", status:"inactive",  floatBalance:3200,   joinDate:"2024-03-05", lastActive:"8 days ago",sectorId:"SEC-01", territoryId:"TER-01" },
  { id:"AGT-004", name:"Diane Ishimwe",           phone:"+250 788 002 001", status:"active",    floatBalance:200000, joinDate:"2023-11-20", lastActive:"Today",    sectorId:"SEC-02", territoryId:"TER-01" },
  { id:"AGT-005", name:"Alexis Tuyishime",        phone:"+250 788 002 002", status:"active",    floatBalance:95000,  joinDate:"2024-01-08", lastActive:"Yesterday",sectorId:"SEC-02", territoryId:"TER-01" },
  { id:"AGT-006", name:"Chantal Mukeshimana",     phone:"+250 788 002 003", status:"suspended", floatBalance:0,      joinDate:"2023-09-12", lastActive:"15 days ago",sectorId:"SEC-02", territoryId:"TER-01" },
  { id:"AGT-007", name:"Fidele Nzeyimana",        phone:"+250 788 003 001", status:"active",    floatBalance:67000,  joinDate:"2024-04-01", lastActive:"Today",    sectorId:"SEC-03", territoryId:"TER-01" },
  { id:"AGT-008", name:"Penelope Umurerwa",       phone:"+250 788 003 002", status:"active",    floatBalance:145000, joinDate:"2024-02-28", lastActive:"Today",    sectorId:"SEC-03", territoryId:"TER-01" },
  { id:"AGT-009", name:"Gerard Ntirenganya",      phone:"+250 788 003 003", status:"inactive",  floatBalance:8000,   joinDate:"2023-12-15", lastActive:"5 days ago",sectorId:"SEC-03", territoryId:"TER-01" },
  { id:"AGT-010", name:"Assumpta Uwamariya",      phone:"+250 788 004 001", status:"active",    floatBalance:180000, joinDate:"2023-10-01", lastActive:"Today",    sectorId:"SEC-04", territoryId:"TER-02" },
  { id:"AGT-011", name:"Dieudonne Habimana",      phone:"+250 788 004 002", status:"active",    floatBalance:112000, joinDate:"2024-01-22", lastActive:"Today",    sectorId:"SEC-04", territoryId:"TER-02" },
  { id:"AGT-012", name:"Angeline Mukamugenzi",    phone:"+250 788 004 003", status:"active",    floatBalance:76000,  joinDate:"2024-03-18", lastActive:"Today",    sectorId:"SEC-04", territoryId:"TER-02" },
  { id:"AGT-013", name:"Theogene Ntaganira",      phone:"+250 788 005 001", status:"active",    floatBalance:90000,  joinDate:"2024-02-05", lastActive:"Yesterday",sectorId:"SEC-05", territoryId:"TER-02" },
  { id:"AGT-014", name:"Josephine Nyiransabimana",phone:"+250 788 005 002", status:"inactive",  floatBalance:4500,   joinDate:"2023-08-30", lastActive:"12 days ago",sectorId:"SEC-05", territoryId:"TER-02" },
  { id:"AGT-015", name:"Celestin Mugisha",        phone:"+250 788 005 003", status:"active",    floatBalance:158000, joinDate:"2024-01-10", lastActive:"Today",    sectorId:"SEC-05", territoryId:"TER-02" },
  { id:"AGT-016", name:"Valentina Uwase",         phone:"+250 788 006 001", status:"active",    floatBalance:63000,  joinDate:"2024-04-12", lastActive:"Today",    sectorId:"SEC-06", territoryId:"TER-02" },
  { id:"AGT-017", name:"Innocent Nkubana",        phone:"+250 788 006 002", status:"active",    floatBalance:135000, joinDate:"2023-12-01", lastActive:"Today",    sectorId:"SEC-06", territoryId:"TER-02" },
  { id:"AGT-018", name:"Claudette Mukamuganga",   phone:"+250 788 006 003", status:"suspended", floatBalance:0,      joinDate:"2023-07-15", lastActive:"22 days ago",sectorId:"SEC-06", territoryId:"TER-02" },
  { id:"AGT-019", name:"Samuel Nshimiyimana",     phone:"+250 788 007 001", status:"active",    floatBalance:215000, joinDate:"2023-09-05", lastActive:"Today",    sectorId:"SEC-07", territoryId:"TER-03" },
  { id:"AGT-020", name:"Fausta Mukashyaka",       phone:"+250 788 007 002", status:"active",    floatBalance:98000,  joinDate:"2024-02-15", lastActive:"Today",    sectorId:"SEC-07", territoryId:"TER-03" },
  { id:"AGT-021", name:"Prosper Ntwari",          phone:"+250 788 007 003", status:"active",    floatBalance:72000,  joinDate:"2024-03-25", lastActive:"Yesterday",sectorId:"SEC-07", territoryId:"TER-03" },
  { id:"AGT-022", name:"Immaculee Ndahimana",     phone:"+250 788 008 001", status:"active",    floatBalance:189000, joinDate:"2023-11-11", lastActive:"Today",    sectorId:"SEC-08", territoryId:"TER-03" },
  { id:"AGT-023", name:"Augustin Mugabo",         phone:"+250 788 008 002", status:"inactive",  floatBalance:6800,   joinDate:"2024-01-30", lastActive:"10 days ago",sectorId:"SEC-08", territoryId:"TER-03" },
  { id:"AGT-024", name:"Celine Uwimana",          phone:"+250 788 008 003", status:"active",    floatBalance:120000, joinDate:"2024-03-08", lastActive:"Today",    sectorId:"SEC-08", territoryId:"TER-03" },
  { id:"AGT-025", name:"Damien Hategekimana",     phone:"+250 788 009 001", status:"active",    floatBalance:88000,  joinDate:"2024-02-20", lastActive:"Today",    sectorId:"SEC-09", territoryId:"TER-03" },
  { id:"AGT-026", name:"Florence Nyirabashyikaribo",phone:"+250 788 009 002",status:"active",   floatBalance:143000, joinDate:"2023-10-22", lastActive:"Today",    sectorId:"SEC-09", territoryId:"TER-03" },
  { id:"AGT-027", name:"Honore Uwimana",          phone:"+250 788 009 003", status:"inactive",  floatBalance:2100,   joinDate:"2023-06-01", lastActive:"18 days ago",sectorId:"SEC-09", territoryId:"TER-03" },
];

// Assign volume & txCount based on float balance
const AGENTS: DemoAgent[] = AGENTS_SEED.map((a) => ({
  ...a,
  totalVolume: Math.round(a.floatBalance * (5 + Math.random() * 15)),
  txCount:     Math.round(20 + Math.random() * 300),
}));

// Sector Champion and Territory Coordinator actor names (mirror sector/territory seed data)
const SC_ACTORS = [
  { name: "Claver Irakoze",    sectorId: "SEC-01", territoryId: "TER-01" },
  { name: "Solange Uwineza",   sectorId: "SEC-02", territoryId: "TER-01" },
  { name: "Pascal Nsabimana",  sectorId: "SEC-03", territoryId: "TER-01" },
  { name: "Beatrice Ingabire", sectorId: "SEC-04", territoryId: "TER-02" },
  { name: "Eric Nshimiyimana", sectorId: "SEC-05", territoryId: "TER-02" },
  { name: "Annette Uwase",     sectorId: "SEC-06", territoryId: "TER-02" },
  { name: "Fabrice Ndayisaba", sectorId: "SEC-07", territoryId: "TER-03" },
  { name: "Josephine Mukiza",  sectorId: "SEC-08", territoryId: "TER-03" },
  { name: "Thierry Bizimana",  sectorId: "SEC-09", territoryId: "TER-03" },
];
const TC_ACTORS = [
  { name: "Olivier Nkurunziza", sectorId: "SEC-01", territoryId: "TER-01" },
  { name: "Vestine Mukamana",   sectorId: "SEC-04", territoryId: "TER-02" },
  { name: "Janvier Habimana",   sectorId: "SEC-07", territoryId: "TER-03" },
];
const FINANCE_ACTOR = { name: "DDIN Finance Team", sectorId: "SEC-01", territoryId: "TER-01" };

// Generate realistic 30-day transaction history
const generateTransactions = (): DemoTransaction[] => {
  const statuses: TxStatus[] = ["completed", "completed", "completed", "pending", "failed"];
  const amounts  = [5000,10000,20000,30000,50000,75000,100000,150000,200000];
  const txs: DemoTransaction[] = [];
  const now = new Date();

  const pickDate = (maxDaysAgo: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - Math.floor(Math.random() * maxDaysAgo));
    d.setHours(7 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
    return d.toISOString();
  };
  const pickAmt  = () => amounts[Math.floor(Math.random() * amounts.length)];
  const pickStat = () => statuses[Math.floor(Math.random() * statuses.length)];
  let seq = 1;

  // ── Agent transactions: cash_in, cash_out, float_purchase ──────────────────
  for (let i = 0; i < 90; i++) {
    const agent = AGENTS[Math.floor(Math.random() * AGENTS.length)];
    const type  = (["cash_in","cash_out","float_purchase"] as TxType[])[Math.floor(Math.random()*3)];
    const desc  = type === "cash_in" ? "Cash deposit from customer"
                : type === "cash_out" ? "Cash withdrawal for customer"
                : "Float top-up via MoMo";
    txs.push({
      id: `TX-${String(seq++).padStart(5,"0")}`,
      agentId: agent.id, agentName: agent.name,
      sectorId: agent.sectorId, territoryId: agent.territoryId,
      type, amount: pickAmt(), status: pickStat(),
      date: pickDate(30), description: desc, actorRole: "Agent",
    });
  }

  // ── Finance transactions: float_loan, float_distribution ──────────────────
  for (let i = 0; i < 20; i++) {
    const target = AGENTS[Math.floor(Math.random() * AGENTS.length)];
    const type   = (["float_loan","float_distribution"] as TxType[])[Math.floor(Math.random()*2)];
    const desc   = type === "float_loan"
      ? `Float loan disbursed to ${target.name}`
      : `Float distributed to ${target.name}`;
    txs.push({
      id: `TX-${String(seq++).padStart(5,"0")}`,
      agentId: FINANCE_ACTOR.name, agentName: FINANCE_ACTOR.name,
      sectorId: target.sectorId, territoryId: target.territoryId,
      type, amount: pickAmt(), status: pickStat(),
      date: pickDate(30), description: desc, actorRole: "Finance",
    });
  }

  // ── Territory Coordinator transactions: float_distribution ────────────────
  for (let i = 0; i < 12; i++) {
    const tc     = TC_ACTORS[Math.floor(Math.random() * TC_ACTORS.length)];
    const target = AGENTS.filter(a => a.territoryId === tc.territoryId)[Math.floor(Math.random()*9)] ?? AGENTS[0];
    txs.push({
      id: `TX-${String(seq++).padStart(5,"0")}`,
      agentId: `TC-${tc.territoryId}`, agentName: tc.name,
      sectorId: tc.sectorId, territoryId: tc.territoryId,
      type: "float_distribution", amount: pickAmt(), status: pickStat(),
      date: pickDate(30),
      description: `Float distributed to ${target.name}`,
      actorRole: "Territory Coordinator",
    });
  }

  // ── Sector Champion transactions: float_distribution, float_purchase ──────
  for (let i = 0; i < 12; i++) {
    const sc   = SC_ACTORS[Math.floor(Math.random() * SC_ACTORS.length)];
    const type = (["float_distribution","float_purchase"] as TxType[])[Math.floor(Math.random()*2)];
    const target = AGENTS.filter(a => a.sectorId === sc.sectorId)[0] ?? AGENTS[0];
    const desc   = type === "float_distribution"
      ? `Float distributed to ${target.name}`
      : "Float top-up via MoMo";
    txs.push({
      id: `TX-${String(seq++).padStart(5,"0")}`,
      agentId: `SC-${sc.sectorId}`, agentName: sc.name,
      sectorId: sc.sectorId, territoryId: sc.territoryId,
      type, amount: pickAmt(), status: pickStat(),
      date: pickDate(30), description: desc, actorRole: "Sector Champion",
    });
  }

  return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

const INITIAL_STATE: DemoState = {
  territories:  TERRITORIES,
  sectors:      SECTORS,
  agents:       AGENTS,
  transactions: generateTransactions(),
  trustBalance: 12_500_000,
};

// ─── Reducer ─────────────────────────────────────────────────────────────────

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "BUY_FLOAT": {
      const now = new Date().toISOString();
      const agent = state.agents.find((a) => a.id === action.agentId);
      if (!agent) return state;

      const newTx: DemoTransaction = {
        id:          `TX-${Date.now()}`,
        agentId:     agent.id,
        agentName:   agent.name,
        sectorId:    agent.sectorId,
        territoryId: agent.territoryId,
        type:        "float_purchase",
        amount:      action.amount,
        status:      "completed",
        date:        now,
        description: "Float top-up via MoMo",
        actorRole:   "Agent",
      };

      return {
        ...state,
        agents: state.agents.map((a) =>
          a.id === action.agentId
            ? { ...a, floatBalance: a.floatBalance + action.amount, txCount: a.txCount + 1, totalVolume: a.totalVolume + action.amount, lastActive: "Just now" }
            : a,
        ),
        transactions: [newTx, ...state.transactions],
      };
    }

    case "DISTRIBUTE_FLOAT": {
      const now   = new Date().toISOString();
      const giver = state.agents.find((a) => a.id === action.fromId);
      const recv  = state.agents.find((a) => a.id === action.toId);
      if (!giver || !recv || giver.floatBalance < action.amount) return state;

      const txGive: DemoTransaction = {
        id: `TX-${Date.now()}-G`, agentId: giver.id, agentName: giver.name,
        sectorId: giver.sectorId, territoryId: giver.territoryId,
        type: "float_distribution", amount: action.amount,
        status: "completed", date: now, description: `Float sent to ${recv.name}`,
        actorRole: "Finance",
      };
      const txRecv: DemoTransaction = {
        id: `TX-${Date.now()}-R`, agentId: recv.id, agentName: recv.name,
        sectorId: recv.sectorId, territoryId: recv.territoryId,
        type: "float_distribution", amount: action.amount,
        status: "completed", date: now, description: `Float received from ${giver.name}`,
        actorRole: "Finance",
      };

      return {
        ...state,
        agents: state.agents.map((a) => {
          if (a.id === action.fromId) return { ...a, floatBalance: a.floatBalance - action.amount };
          if (a.id === action.toId)   return { ...a, floatBalance: a.floatBalance + action.amount, lastActive: "Just now" };
          return a;
        }),
        transactions: [txGive, txRecv, ...state.transactions],
      };
    }

    case "UPDATE_AGENT_STATUS":
      return {
        ...state,
        agents: state.agents.map((a) =>
          a.id === action.agentId ? { ...a, status: action.status } : a,
        ),
      };

    case "ADD_AGENT": {
      const seq = String(state.agents.length + 1).padStart(3, "0");
      const newAgent: DemoAgent = {
        id:           `AGT-${seq}`,
        name:         action.payload.name,
        phone:        action.payload.phone,
        status:       "inactive",
        floatBalance: 0,
        totalVolume:  0,
        txCount:      0,
        joinDate:     new Date().toISOString().split("T")[0],
        lastActive:   "Just now",
        sectorId:     action.payload.sectorId,
        territoryId:  action.payload.territoryId,
      };
      return { ...state, agents: [...state.agents, newAgent] };
    }

    case "TRUST_TOPUP":
      return { ...state, trustBalance: state.trustBalance + action.amount };

    case "TRUST_DEDUCT":
      return { ...state, trustBalance: Math.max(0, state.trustBalance - action.amount) };

    case "RESET":
      return INITIAL_STATE;

    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface DemoContextType {
  state:              DemoState;
  buyFloat:           (agentId: string, amount: number) => void;
  distributeFloat:    (fromId: string, toId: string, amount: number) => void;
  updateAgentStatus:  (agentId: string, status: AgentStatus) => void;
  addAgent:           (payload: NewAgentPayload) => void;
  topupTrust:         (amount: number) => void;
  deductTrust:        (amount: number) => void;
  // Selectors
  getAgentsByTerritory: (territoryId: string) => DemoAgent[];
  getAgentsBySector:    (sectorId: string)    => DemoAgent[];
  getSectorsByTerritory:(territoryId: string) => DemoSector[];
  getTxByAgent:         (agentId: string)     => DemoTransaction[];
  getTxByTerritory:     (territoryId: string) => DemoTransaction[];
  getTxBySector:        (sectorId: string)    => DemoTransaction[];
  getNetworkFloatTotal: ()                    => number;
  getTerritoryFloatTotal:(territoryId: string)=> number;
  getSectorFloatTotal:  (sectorId: string)    => number;
  getLowFloatAgents:    (threshold?: number)  => DemoAgent[];
  getActiveAgentCount:  (scope?: { territoryId?: string; sectorId?: string }) => number;
  getTodayTx:           (scope?: { territoryId?: string; sectorId?: string; agentId?: string }) => DemoTransaction[];
  getWeekTx:            (scope?: { territoryId?: string; sectorId?: string; agentId?: string }) => DemoTransaction[];
  getMonthTx:           (scope?: { territoryId?: string; sectorId?: string; agentId?: string }) => DemoTransaction[];
  // My agent id (for agent role)
  myAgent:              DemoAgent | undefined;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

// ─── Provider ────────────────────────────────────────────────────────────────

const STORAGE_KEY = "demoStore_v2";

export const DemoProvider = ({ children, myAgentId }: { children: ReactNode; myAgentId?: string }) => {
  const persisted = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<DemoState>;
      // Merge with INITIAL_STATE so any new fields added later always have a default
      return { ...INITIAL_STATE, ...parsed } as DemoState;
    } catch {
      return null;
    }
  })();

  const [state, dispatch] = useReducer(reducer, persisted ?? INITIAL_STATE);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore quota errors */ }
  }, [state]);

  const buyFloat          = useCallback((agentId: string, amount: number)  => dispatch({ type: "BUY_FLOAT",          agentId, amount }),           []);
  const distributeFloat   = useCallback((from: string, to: string, amt: number) => dispatch({ type: "DISTRIBUTE_FLOAT", fromId: from, toId: to, amount: amt }), []);
  const updateAgentStatus = useCallback((agentId: string, status: AgentStatus) => dispatch({ type: "UPDATE_AGENT_STATUS", agentId, status }), []);
  const addAgent          = useCallback((payload: NewAgentPayload)          => dispatch({ type: "ADD_AGENT", payload }),                          []);
  const topupTrust        = useCallback((amount: number) => dispatch({ type: "TRUST_TOPUP",  amount }), []);
  const deductTrust       = useCallback((amount: number) => dispatch({ type: "TRUST_DEDUCT", amount }), []);

  // ── Selectors ────────────────────────────────────────────────────────────

  const getAgentsByTerritory  = useCallback((tid: string) => state.agents.filter((a) => a.territoryId === tid), [state.agents]);
  const getAgentsBySector     = useCallback((sid: string) => state.agents.filter((a) => a.sectorId === sid),    [state.agents]);
  const getSectorsByTerritory = useCallback((tid: string) => state.sectors.filter((s) => s.territoryId === tid), [state.sectors]);

  const getTxByAgent     = useCallback((aid: string) => state.transactions.filter((t) => t.agentId     === aid), [state.transactions]);
  const getTxByTerritory = useCallback((tid: string) => state.transactions.filter((t) => t.territoryId === tid), [state.transactions]);
  const getTxBySector    = useCallback((sid: string) => state.transactions.filter((t) => t.sectorId    === sid), [state.transactions]);

  const getNetworkFloatTotal      = useCallback(() => state.agents.reduce((s, a) => s + a.floatBalance, 0), [state.agents]);
  const getTerritoryFloatTotal    = useCallback((tid: string) => state.agents.filter((a) => a.territoryId === tid).reduce((s, a) => s + a.floatBalance, 0), [state.agents]);
  const getSectorFloatTotal       = useCallback((sid: string) => state.agents.filter((a) => a.sectorId === sid).reduce((s, a) => s + a.floatBalance, 0), [state.agents]);
  const getLowFloatAgents         = useCallback((threshold = 20000) => state.agents.filter((a) => a.floatBalance < threshold && a.status !== "suspended"), [state.agents]);

  const getActiveAgentCount = useCallback((scope?: { territoryId?: string; sectorId?: string }) => {
    let pool = state.agents;
    if (scope?.territoryId) pool = pool.filter((a) => a.territoryId === scope.territoryId);
    if (scope?.sectorId)    pool = pool.filter((a) => a.sectorId    === scope.sectorId);
    return pool.filter((a) => a.status === "active").length;
  }, [state.agents]);

  const dayStart = (daysAgo = 0) => {
    const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(0,0,0,0); return d;
  };

  const filterTx = (pool: DemoTransaction[], from: Date, to: Date) =>
    pool.filter((t) => { const d = new Date(t.date); return d >= from && d < to; });

  const scopedTx = useCallback((scope?: { territoryId?: string; sectorId?: string; agentId?: string }) => {
    let pool = state.transactions;
    if (scope?.territoryId) pool = pool.filter((t) => t.territoryId === scope.territoryId);
    if (scope?.sectorId)    pool = pool.filter((t) => t.sectorId    === scope.sectorId);
    if (scope?.agentId)     pool = pool.filter((t) => t.agentId     === scope.agentId);
    return pool;
  }, [state.transactions]);

  const getTodayTx = useCallback((scope?: { territoryId?: string; sectorId?: string; agentId?: string }) =>
    filterTx(scopedTx(scope), dayStart(0), dayStart(-1)), [scopedTx]);

  const getWeekTx = useCallback((scope?: { territoryId?: string; sectorId?: string; agentId?: string }) =>
    filterTx(scopedTx(scope), dayStart(7), dayStart(-1)), [scopedTx]);

  const getMonthTx = useCallback((scope?: { territoryId?: string; sectorId?: string; agentId?: string }) =>
    filterTx(scopedTx(scope), dayStart(30), dayStart(-1)), [scopedTx]);

  const myAgent = myAgentId ? state.agents.find((a) => a.id === myAgentId) : undefined;

  return (
    <DemoContext.Provider value={{
      state,
      buyFloat, distributeFloat, updateAgentStatus, addAgent, topupTrust, deductTrust,
      getAgentsByTerritory, getAgentsBySector, getSectorsByTerritory,
      getTxByAgent, getTxByTerritory, getTxBySector,
      getNetworkFloatTotal, getTerritoryFloatTotal, getSectorFloatTotal,
      getLowFloatAgents, getActiveAgentCount,
      getTodayTx, getWeekTx, getMonthTx,
      myAgent,
    }}>
      {children}
    </DemoContext.Provider>
  );
};

// ─── Hook ────────────────────────────────────────────────────────────────────

export const useDemoStore = (): DemoContextType => {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemoStore must be used within DemoProvider");
  return ctx;
};

// ─── Utility ─────────────────────────────────────────────────────────────────

export const fmtRWF = (n: number) =>
  `RWF ${Math.round(n).toLocaleString("en-US")}`;

export const fmtK = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(0)}K` : String(n);
