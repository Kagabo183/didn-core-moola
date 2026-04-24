/**
 * FLOAT MANAGEMENT
 *
 * Float operations by role:
 *   agent               → Buy Float only (MoMo / Bank)
 *   sector_champion     → Buy Float + Distribute (to Agents in their sector only)
 *   territory_coordinator→ Buy Float + Distribute (to Champions or Agents in territory)
 *   finance             → Trust Account Top-up + Distribute (to TC / Champion / Agent) + Monitor
 *   agent_network_manager→ Monitor only
 *   super_admin         → Everything
 *
 * Distribute recipient type visibility:
 *   finance / super_admin     → TC | Champion | Agent
 *   territory_coordinator     → Champion | Agent   (scoped to their territory)
 *   sector_champion           → Agent only         (scoped to their sector)
 */
import { FC, Fragment, useState, useEffect, useRef, useCallback, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth, UserRole } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import axios from "axios";
import { useLocation } from "react-router-dom";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "../admin/admin-date-range";

// ─── Role capability matrix ──────────────────────────────────────────────────

type FloatTab = "buy" | "trust" | "distribute" | "monitor" | "history";

interface RoleCaps {
  canBuy:        boolean;
  canTrust:      boolean;
  canDistribute: boolean;
  canMonitor:    boolean;
  defaultTab:    FloatTab;
}

const CAPS: Record<UserRole, RoleCaps> = {
  agent:                { canBuy: true,  canTrust: false, canDistribute: true,  canMonitor: false, defaultTab: "buy"     },
  sector_champion:      { canBuy: true,  canTrust: false, canDistribute: true,  canMonitor: true,  defaultTab: "buy"     },
  territory_coordinator:{ canBuy: true,  canTrust: false, canDistribute: true,  canMonitor: true,  defaultTab: "buy"     },
  finance:              { canBuy: false, canTrust: true,  canDistribute: true,  canMonitor: true,  defaultTab: "trust"   },
  agent_network_manager:{ canBuy: false, canTrust: false, canDistribute: false, canMonitor: true,  defaultTab: "monitor" },
  super_admin:          { canBuy: false, canTrust: true,  canDistribute: true,  canMonitor: true,  defaultTab: "trust"   },
};

const TRUST_ACCOUNT = {
  name:   "DDIN Trust Account",
  bank:   "Bank of Kigali",
  number: "100-200-300-001",
};

// ─── Recipient types for Distribute ──────────────────────────────────────────

type RecipientType = "tc" | "champion" | "agent";

interface RecipientEntry {
  id:           string;
  name:         string;
  code:         string;   // AGT-001 / SEC-01 / TER-01
  subtitle:     string;   // sector name, territory name, phone
  floatBalance: number;
  status?:      string;
}

// ─── Toast ───────────────────────────────────────────────────────────────────

interface Toast { id: number; msg: string; type: "success" | "error" | "info" }

const ToastBar: FC<{ toasts: Toast[]; dismiss: (id: number) => void }> = ({ toasts, dismiss }) => (
  <div className="fixed bottom-6 right-6 z-[9999] space-y-2 pointer-events-none">
    {toasts.map(t => (
      <div key={t.id} className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm text-white pointer-events-auto ${t.type === "success" ? "bg-green-600" : t.type === "error" ? "bg-red-600" : "bg-indigo-600"}`}>
        <i className={`text-base flex-shrink-0 bx ${t.type === "success" ? "bx-check-circle" : t.type === "error" ? "bx-error-circle" : "bx-info-circle"}`}></i>
        <span className="flex-1">{t.msg}</span>
        <button onClick={() => dismiss(t.id)} className="ml-2 opacity-60 hover:opacity-100 text-lg leading-none">×</button>
      </div>
    ))}
  </div>
);

// ─── Confirm modal ────────────────────────────────────────────────────────────

const Confirm: FC<{ title: string; body: string; onOk: () => void; onCancel: () => void }> = ({ title, body, onOk, onCancel }) => (
  <div className="fixed inset-0 z-[9998] bg-black/40 flex items-center justify-center p-4">
    <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-2xl p-6 max-w-sm w-full">
      <h3 className="font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-sm text-gray-500 dark:text-white/60 mb-6">{body}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 border border-gray-200 dark:border-defaultborder/20 text-gray-700 dark:text-white rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-bodybg transition">Cancel</button>
        <button onClick={onOk}     className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-indigo-700 transition">Confirm</button>
      </div>
    </div>
  </div>
);

// ─── Quick amount selector ────────────────────────────────────────────────────

const QuickAmounts: FC<{ current: number; onSelect: (v: number) => void; amounts?: number[] }> = ({
  current, onSelect, amounts = [5000, 10000, 25000, 50000, 100000],
}) => (
  <div className="flex flex-wrap gap-2 mt-2">
    {amounts.map(amt => (
      <button key={amt} type="button" onClick={() => onSelect(amt)}
        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${current === amt ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 text-gray-600 dark:text-white/60 dark:border-defaultborder/20 hover:bg-gray-50 dark:hover:bg-bodybg"}`}>
        {fmtRWF(amt)}
      </button>
    ))}
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const FloatManagement: FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const isAdminFloatPage = location.pathname.includes("/admin/float");
  const { selectedRange } = useAdminDateRange();
  const role = (user?.role ?? "agent") as UserRole;
  const caps = CAPS[role] ?? CAPS.agent;

  const {
    state, buyFloat, distributeFloat, topupTrust, deductTrust,
    getAgentsBySector, getAgentsByTerritory,
    getLowFloatAgents,
  } = useDemoStore();

  const myAgentRecord = useMemo(() =>
    state.agents.find(a => a.id === user?.agentId) ?? state.agents[0],
  [state.agents, user]);

  const [myBalance, setMyBalance] = useState<number>(() => myAgentRecord?.floatBalance ?? 50000);
  useEffect(() => { setMyBalance(myAgentRecord?.floatBalance ?? 50000); }, [myAgentRecord?.floatBalance]);

  const [tab, setTab] = useState<FloatTab>(caps.defaultTab);

  // ── Toast ─────────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((msg: string, type: Toast["type"] = "info") => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 5000);
  }, []);
  const dismissToast = (id: number) => setToasts(p => p.filter(t => t.id !== id));

  // ══════════════════════════════════════════════════════════════════════════
  // BUY FLOAT (TC / SC / Agent)
  // ══════════════════════════════════════════════════════════════════════════
  type BuyStep   = "form" | "waiting" | "done";
  type PayMethod = "momo" | "bank";
  const [buyStep,     setBuyStep]     = useState<BuyStep>("form");
  const [buyAmount,   setBuyAmount]   = useState("");
  const [payMethod,   setPayMethod]   = useState<PayMethod>("momo");
  const [momoPhone,   setMomoPhone]   = useState("");
  const [creditedAmt, setCreditedAmt] = useState(0);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current); }, []);

  const parsedBuy = parseFloat(buyAmount) || 0;

  const handleBuySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBuy < 1000) return;
    if (payMethod === "momo" && !momoPhone.trim()) return;
    setBuyStep("waiting");
    pollRef.current = setTimeout(() => {
      buyFloat(myAgentRecord.id, parsedBuy);
      setCreditedAmt(parsedBuy);
      setBuyStep("done");
      showToast(`Float credited: ${fmtRWF(parsedBuy)}`, "success");
    }, 2000 + Math.random() * 2000);
  };

  const resetBuy = () => {
    if (pollRef.current) clearTimeout(pollRef.current);
    setBuyStep("form"); setBuyAmount(""); setMomoPhone(""); setPayMethod("momo");
  };

  // ══════════════════════════════════════════════════════════════════════════
  // TRUST ACCOUNT TOP-UP (Finance / Super Admin)
  // ══════════════════════════════════════════════════════════════════════════
  type TrustStep = "form" | "processing" | "done";
  const [trustStep,        setTrustStep]        = useState<TrustStep>("form");
  const [trustAmount,      setTrustAmount]       = useState("");
  const [trustSource,      setTrustSource]       = useState<string>("");
  const [trustRef,         setTrustRef]          = useState("");
  const [trustNote,        setTrustNote]         = useState("");
  const [trustRecorded,    setTrustRecorded]     = useState(0);
  const [showTrustConfirm, setShowTrustConfirm]  = useState(false);

  const parsedTrust = parseFloat(trustAmount) || 0;

  const handleTrustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedTrust < 1000 || !trustRef.trim() || !trustSource) return;
    setShowTrustConfirm(true);
  };

  const submitTrustTopup = () => {
    setShowTrustConfirm(false);
    setTrustStep("processing");
    setTimeout(() => {
      topupTrust(parsedTrust);
      setTrustRecorded(parsedTrust);
      setTrustStep("done");
      showToast(`${fmtRWF(parsedTrust)} recorded into trust account`, "success");
    }, 1800);
  };

  const resetTrust = () => {
    setTrustStep("form"); setTrustAmount(""); setTrustSource(""); setTrustRef(""); setTrustNote("");
  };

  // ══════════════════════════════════════════════════════════════════════════
  // DISTRIBUTE FLOAT — recipient type selector
  // ══════════════════════════════════════════════════════════════════════════

  // Which recipient types can this role distribute to?
  const availableRecipientTypes: { key: RecipientType; label: string; icon: string }[] = useMemo(() => {
    if (role === "finance" || role === "super_admin") {
      return [
        { key: "tc",       label: "Territory Coordinator", icon: "bx bx-map-alt"  },
        { key: "champion", label: "Sector Champion",        icon: "bx bx-sitemap"  },
        { key: "agent",    label: "Agent",                  icon: "bx bx-group"    },
      ];
    }
    if (role === "territory_coordinator") {
      return [
        { key: "champion", label: "Sector Champion", icon: "bx bx-sitemap" },
        { key: "agent",    label: "Agent",            icon: "bx bx-group"   },
      ];
    }
    // agent / sector_champion → other agents only
    return [{ key: "agent", label: "Agent", icon: "bx bx-group" }];
  }, [role]);

  const [distRecipientType, setDistRecipientType] = useState<RecipientType>(
    availableRecipientTypes[availableRecipientTypes.length - 1].key,
  );

  // Build the recipient list for the currently selected type + role scope
  const computedRecipients: RecipientEntry[] = useMemo(() => {
    if (distRecipientType === "tc") {
      return state.territories.map(t => {
        const tAgents = getAgentsByTerritory(t.id);
        const simBal  = Math.round(tAgents.reduce((s, a) => s + a.floatBalance, 0) * 0.18);
        return {
          id:           `TC-${t.id}`,
          name:         t.coordinatorName,
          code:         t.id,
          subtitle:     t.name,
          floatBalance: simBal,
        };
      });
    }

    if (distRecipientType === "champion") {
      const sectors =
        role === "territory_coordinator"
          ? state.sectors.filter(s => s.territoryId === (user?.territoryId ?? state.territories[0]?.id))
          : state.sectors;
      return sectors.map(s => {
        const sAgents = getAgentsBySector(s.id);
        const simBal  = Math.round(sAgents.reduce((sum, a) => sum + a.floatBalance, 0) * 0.12);
        return {
          id:           `SC-${s.id}`,
          name:         s.championName,
          code:         s.id,
          subtitle:     s.name,
          floatBalance: simBal,
        };
      });
    }

    // "agent" type — scope by role, always exclude self and suspended agents
    const agents =
      role === "sector_champion"
        ? getAgentsBySector(user?.sectorId ?? state.sectors[0]?.id ?? "SEC-01")
        : role === "territory_coordinator"
          ? getAgentsByTerritory(user?.territoryId ?? state.territories[0]?.id ?? "TER-01")
          : state.agents;

    return agents
      .filter(a => a.id !== myAgentRecord?.id && a.status !== "suspended")
      .map(a => ({
        id:           a.id,
        name:         a.name,
        code:         a.id,
        subtitle:     state.sectors.find(s => s.id === a.sectorId)?.name ?? a.sectorId,
        floatBalance: a.floatBalance,
        status:       a.status,
      }));
  }, [distRecipientType, role, user, state, getAgentsBySector, getAgentsByTerritory]);

  const [distForm, setDistForm]             = useState({ recipientId: "", amount: "", pin: "" });
  const [isDistributing, setIsDistributing] = useState(false);
  const [showConfirm,    setShowConfirm]    = useState(false);

  // Reset recipient selection when type changes
  useEffect(() => {
    setDistForm(f => ({ ...f, recipientId: "" }));
  }, [distRecipientType]);

  const parsedDist      = parseFloat(distForm.amount) || 0;
  const selectedEntry   = computedRecipients.find(r => r.id === distForm.recipientId);

  const isFinanceOrAdmin = role === "finance" || role === "super_admin";
  const distBalance =
    isFinanceOrAdmin
      ? state.trustBalance
      : myBalance;

  const distErr = parsedDist > distBalance ? "Exceeds available float" : null;

  const handleDistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedDist < 1 || parsedDist > distBalance || !distForm.pin.trim() || !distForm.recipientId) return;
    setShowConfirm(true);
  };

  const submitDistribute = async () => {
    setShowConfirm(false);
    setIsDistributing(true);

    if (distRecipientType === "agent") {
      const apiBase = import.meta.env.VITE_API_BASE_URL || "";
      try {
        const token = JSON.parse(localStorage.getItem("token") ?? "null");
        await axios.post(
          `${apiBase}/api/v1/agent/float/distribute`,
          { recipientId: distForm.recipientId, amount: parsedDist, pin: distForm.pin },
          { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } },
        );
      } catch { /* demo fallback */ }

      if (isFinanceOrAdmin) {
        buyFloat(distForm.recipientId, parsedDist);
        deductTrust(parsedDist);
      } else {
        distributeFloat(myAgentRecord.id, distForm.recipientId, parsedDist);
      }
    } else if (isFinanceOrAdmin) {
      // TC or Champion distribution from Finance/Admin — deduct from trust
      deductTrust(parsedDist);
    }
    // TC / Champion distributions by non-finance: show success (no store entity to update in demo)

    showToast(`${fmtRWF(parsedDist)} distributed to ${selectedEntry?.name ?? distForm.recipientId}`, "success");
    setDistForm({ recipientId: "", amount: "", pin: "" });
    setIsDistributing(false);
  };

  // ══════════════════════════════════════════════════════════════════════════
  // MONITOR
  // ══════════════════════════════════════════════════════════════════════════

  const rangeTransactions = useMemo(
    () => isAdminFloatPage ? filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date) : state.transactions,
    [isAdminFloatPage, selectedRange, state.transactions],
  );

  const monitorAgents = useMemo(() => {
    if (role === "sector_champion")       return getAgentsBySector(user?.sectorId ?? "SEC-01");
    if (role === "territory_coordinator") return getAgentsByTerritory(user?.territoryId ?? "TER-01");
    return state.agents;
  }, [role, user, state, getAgentsBySector, getAgentsByTerritory]);

  const scopedMonitorAgents = useMemo(() => {
    if (!isAdminFloatPage) return monitorAgents;
    const agentIds = new Set(rangeTransactions.map((transaction) => transaction.agentId));
    return monitorAgents.filter((agent) => agentIds.has(agent.id));
  }, [isAdminFloatPage, monitorAgents, rangeTransactions]);

  const lowFloat    = getLowFloatAgents(20000).filter(a => scopedMonitorAgents.some(m => m.id === a.id));
  const totalFloat  = scopedMonitorAgents.reduce((s, a) => s + a.floatBalance, 0);
  const activeCount = scopedMonitorAgents.filter(a => a.status === "active").length;

  // ══════════════════════════════════════════════════════════════════════════
  // HISTORY
  // ══════════════════════════════════════════════════════════════════════════

  const historyTx = useMemo(() => {
    let pool = rangeTransactions.filter(t =>
      t.type === "float_purchase" || t.type === "float_distribution",
    );
    if (role === "agent")                 pool = pool.filter(t => t.agentId === myAgentRecord?.id);
    if (role === "sector_champion")       pool = pool.filter(t => t.sectorId === user?.sectorId);
    if (role === "territory_coordinator") pool = pool.filter(t => t.territoryId === user?.territoryId);
    return pool.slice(0, 50);
  }, [rangeTransactions, role, user, myAgentRecord]);

  // ── Visible tabs ──────────────────────────────────────────────────────────
  const visibleTabs: { key: FloatTab; label: string; icon: string }[] = [
    ...(caps.canBuy        ? [{ key: "buy"        as FloatTab, label: "Buy Float",     icon: "bx bx-plus-circle"     }] : []),
    ...(caps.canTrust      ? [{ key: "trust"       as FloatTab, label: "Trust Account", icon: "bx bx-bank"            }] : []),
    ...(caps.canDistribute ? [{ key: "distribute"  as FloatTab, label: role === "agent" ? "Transfer Float" : "Distribute", icon: "bx bx-transfer-alt" }] : []),
    ...(caps.canMonitor    ? [{ key: "monitor"     as FloatTab, label: "Monitor",       icon: "bx bx-bar-chart-alt-2" }] : []),
    { key: "history" as FloatTab, label: "History", icon: "bx bx-receipt" },
  ];

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <Fragment>
      <Pageheader currentpage="Float Management" activepage="Float" mainpage="Float Management" />
      <ToastBar toasts={toasts} dismiss={dismissToast} />

      {isAdminFloatPage && (
        <div className="mb-5">
          <AdminDateRangeBar description="Keep the admin date range active while monitoring float balances and history." />
        </div>
      )}

      {showConfirm && selectedEntry && (
        <Confirm
          title="Confirm Float Transfer"
          body={`Send ${fmtRWF(parsedDist)} to ${selectedEntry.name} (${selectedEntry.code})? This cannot be undone.`}
          onOk={submitDistribute}
          onCancel={() => setShowConfirm(false)}
        />
      )}

      {showTrustConfirm && (
        <Confirm
          title="Record Incoming Funds"
          body={`Record ${fmtRWF(parsedTrust)} into the trust account from ${trustSource}? Ref: ${trustRef}. This cannot be undone.`}
          onOk={submitTrustTopup}
          onCancel={() => setShowTrustConfirm(false)}
        />
      )}

      <div className="space-y-5">

        {/* ── KPI strip ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {isFinanceOrAdmin ? (
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl p-5 text-white">
              <p className="text-xs font-semibold text-emerald-50 uppercase tracking-wide">Trust Account</p>
              <p className="text-3xl font-extrabold mt-1 text-white">{fmtRWF(state.trustBalance)}</p>
              <p className="text-xs text-emerald-100 mt-1 font-medium">{TRUST_ACCOUNT.bank} · {TRUST_ACCOUNT.number}</p>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl p-5 text-white">
              <p className="text-xs font-semibold text-white/70 uppercase tracking-wide">My Float Balance</p>
              <p className="text-3xl font-extrabold mt-1">{fmtRWF(myBalance)}</p>
              <p className="text-xs text-white/60 mt-1">Available for distribution</p>
            </div>
          )}

          {caps.canMonitor ? (
            <>
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">Network Float</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{fmtRWF(totalFloat)}</p>
                <p className="text-xs text-gray-400 mt-1">{activeCount} active agents</p>
              </div>
              <div className={`rounded-xl border p-5 shadow-sm ${lowFloat.length > 0 ? "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30" : "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/30"}`}>
                <p className={`text-xs font-semibold uppercase tracking-wide ${lowFloat.length > 0 ? "text-red-600" : "text-green-600"}`}>Low Float Alerts</p>
                <p className={`text-2xl font-bold mt-1 ${lowFloat.length > 0 ? "text-red-700" : "text-green-700"}`}>{lowFloat.length}</p>
                <p className={`text-xs mt-1 ${lowFloat.length > 0 ? "text-red-500" : "text-green-500"}`}>{lowFloat.length > 0 ? "agents below RWF 20,000" : "all agents healthy"}</p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">Float Purchases</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {historyTx.filter(t => t.type === "float_purchase" && t.status === "completed").length}
                </p>
                <p className="text-xs text-gray-400 mt-1">completed this month</p>
              </div>
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">Total Bought</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {fmtRWF(historyTx.filter(t => t.type === "float_purchase" && t.status === "completed").reduce((s, t) => s + t.amount, 0))}
                </p>
                <p className="text-xs text-gray-400 mt-1">all time</p>
              </div>
            </>
          )}
        </div>

        {/* ── Tab container ─────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 shadow-sm">

          <div className="flex flex-wrap gap-1 p-4 border-b border-gray-100 dark:border-defaultborder/10">
            {visibleTabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition ${tab === t.key ? "bg-indigo-600 text-white" : "text-gray-500 hover:text-gray-700 dark:text-white/50 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-bodybg"}`}>
                <i className={t.icon}></i>
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">

            {/* ══════════════════════════════════════════════════════════════
                BUY FLOAT TAB
            ══════════════════════════════════════════════════════════════ */}
            {tab === "buy" && caps.canBuy && (
              <div className="max-w-lg mx-auto">
                {buyStep === "form" && (
                  <form onSubmit={handleBuySubmit} className="space-y-5">
                    <div className="flex items-center justify-between bg-indigo-50 dark:bg-indigo-500/10 rounded-xl px-4 py-3">
                      <span className="text-sm text-indigo-700 dark:text-indigo-400 font-medium">Current Balance</span>
                      <span className="text-sm font-bold text-indigo-800 dark:text-indigo-300">{fmtRWF(myBalance)}</span>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Amount (RWF)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">RWF</span>
                        <input type="number" value={buyAmount} onChange={e => setBuyAmount(e.target.value)}
                          placeholder="0" min="1000" step="500"
                          className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl pl-14 pr-4 py-3 text-xl font-bold focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
                          required />
                      </div>
                      {parsedBuy > 0 && parsedBuy < 1000 && <p className="mt-1.5 text-xs text-red-600">Minimum is RWF 1,000</p>}
                      <QuickAmounts current={parsedBuy} onSelect={v => setBuyAmount(String(v))} />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-2">Payment Method</label>
                      <div className="grid grid-cols-2 gap-3">
                        {([
                          { key: "momo" as PayMethod, icon: "bx bx-mobile-alt", label: "Mobile Money", sub: "MTN / Airtel MoMo" },
                          { key: "bank" as PayMethod, icon: "bx bx-building",   label: "Bank Transfer", sub: "Any Rwandan bank" },
                        ]).map(m => (
                          <button key={m.key} type="button" onClick={() => setPayMethod(m.key)}
                            className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition ${payMethod === m.key ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" : "border-gray-200 dark:border-defaultborder/20 hover:border-gray-300"}`}>
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${payMethod === m.key ? "bg-indigo-100 text-indigo-600" : "bg-gray-100 text-gray-500"}`}>
                              <i className={`${m.icon} text-lg`}></i>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-800 dark:text-white">{m.label}</p>
                              <p className="text-xs text-gray-500 dark:text-white/40">{m.sub}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {payMethod === "momo" && (
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Your MoMo Number</label>
                        <div className="relative">
                          <i className="bx bx-mobile-alt absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
                          <input type="tel" value={momoPhone} onChange={e => setMomoPhone(e.target.value)}
                            placeholder="+250 7xx xxx xxx"
                            className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
                            required />
                        </div>
                      </div>
                    )}

                    {payMethod === "bank" && (
                      <div className="bg-gray-50 dark:bg-bodybg border border-gray-200 dark:border-defaultborder/20 rounded-xl p-4 space-y-2 text-sm">
                        <p className="font-semibold text-gray-800 dark:text-white">Bank Transfer Instructions</p>
                        <div className="space-y-1 text-gray-600 dark:text-white/60">
                          <p>Bank: <span className="font-semibold text-gray-800 dark:text-white">Bank of Kigali</span></p>
                          <p>Account: <span className="font-mono font-semibold text-gray-800 dark:text-white">100-200-300-001</span></p>
                          <p>Account Name: <span className="font-semibold text-gray-800 dark:text-white">DDIN Float Management</span></p>
                          <p>Reference: <span className="font-mono font-semibold text-indigo-600">{user?.id ?? "YOUR-ID"}</span></p>
                        </div>
                        <p className="text-xs text-gray-400 pt-1">Float will be credited automatically once payment is confirmed.</p>
                      </div>
                    )}

                    <button type="submit"
                      disabled={parsedBuy < 1000 || (payMethod === "momo" && !momoPhone.trim())}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed">
                      {payMethod === "momo" ? <><i className="bx bx-mobile-alt"></i> Send Payment Request</> : <><i className="bx bx-building"></i> I've Made the Transfer</>}
                    </button>
                  </form>
                )}

                {buyStep === "waiting" && (
                  <div className="flex flex-col items-center gap-5 py-12 text-center">
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
                      <div className="absolute inset-0 rounded-full border-4 border-t-indigo-600 animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <i className={`text-2xl text-indigo-600 bx ${payMethod === "momo" ? "bx-mobile-alt" : "bx-building"}`}></i>
                      </div>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">
                        {payMethod === "momo" ? "Waiting for MoMo confirmation" : "Verifying bank transfer"}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-white/50 mt-1.5 max-w-xs mx-auto">
                        {payMethod === "momo" ? "Approve the payment prompt on your phone." : "Verifying your transfer…"}
                      </p>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 rounded-2xl px-6 py-4 w-full max-w-xs text-left">
                      <p className="text-xs text-indigo-500 mb-0.5">Amount pending</p>
                      <p className="text-2xl font-extrabold text-gray-900 dark:text-white">{fmtRWF(parsedBuy)}</p>
                    </div>
                    <button onClick={resetBuy} className="text-sm text-gray-400 hover:text-gray-600 underline">Cancel</button>
                  </div>
                )}

                {buyStep === "done" && (
                  <div className="flex flex-col items-center gap-5 py-8 text-center">
                    <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                      <i className="bx bx-check-circle text-5xl text-green-500"></i>
                    </div>
                    <div>
                      <p className="text-2xl font-extrabold text-gray-900 dark:text-white">Float Credited</p>
                      <p className="text-sm text-gray-500 dark:text-white/50 mt-1">Your account has been topped up.</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-2xl py-6 px-8 w-full max-w-xs">
                      <p className="text-sm text-green-700 dark:text-green-400 font-medium">Credited</p>
                      <p className="text-4xl font-extrabold text-green-700 dark:text-green-400 mt-1">{fmtRWF(creditedAmt)}</p>
                      <p className="text-xs text-green-500 mt-1">New balance: {fmtRWF(myBalance)}</p>
                    </div>
                    <div className="flex gap-3 w-full max-w-xs">
                      <button onClick={resetBuy} className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 font-semibold hover:bg-indigo-700 transition text-sm">Buy More</button>
                      <button onClick={() => setTab("history")} className="border border-gray-200 dark:border-defaultborder/20 text-gray-700 dark:text-white rounded-xl px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-bodybg transition">History</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                TRUST ACCOUNT TAB
            ══════════════════════════════════════════════════════════════ */}
            {tab === "trust" && caps.canTrust && (
              <div className="max-w-lg mx-auto">
                {trustStep === "form" && (
                  <form onSubmit={handleTrustSubmit} className="space-y-5">
                    <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                        <i className="bx bx-bank text-emerald-600 text-2xl"></i>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">{TRUST_ACCOUNT.name}</p>
                        <p className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">{fmtRWF(state.trustBalance)}</p>
                        <p className="text-xs text-emerald-600 dark:text-emerald-500">{TRUST_ACCOUNT.bank} · {TRUST_ACCOUNT.number}</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Amount (RWF)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">RWF</span>
                        <input type="number" value={trustAmount} onChange={e => setTrustAmount(e.target.value)}
                          placeholder="0" min="1000" step="1000"
                          className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl pl-14 pr-4 py-3 text-xl font-bold focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 outline-none"
                          required />
                      </div>
                      <QuickAmounts current={parsedTrust} onSelect={v => setTrustAmount(String(v))} amounts={[50000, 100000, 250000, 500000, 1000000]} />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Source</label>
                      <select value={trustSource} onChange={e => setTrustSource(e.target.value)}
                        className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 outline-none"
                        required>
                        <option value="">Select source…</option>
                        <option value="Bank of Kigali">Bank of Kigali</option>
                        <option value="MTN MoMo">MTN MoMo</option>
                        <option value="Airtel MoMo">Airtel MoMo</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Reference Number</label>
                      <div className="relative">
                        <i className="bx bx-hash absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
                        <input type="text" value={trustRef} onChange={e => setTrustRef(e.target.value)}
                          placeholder="e.g. TRF-2024-001"
                          className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 outline-none"
                          required />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-white/80 mb-1.5">Note <span className="font-normal text-gray-400">(optional)</span></label>
                      <textarea value={trustNote} onChange={e => setTrustNote(e.target.value)}
                        placeholder="Additional details about this transaction…"
                        rows={2}
                        className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 outline-none resize-none" />
                    </div>

                    <button type="submit"
                      disabled={parsedTrust < 1000 || !trustRef.trim() || !trustSource}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed">
                      <i className="bx bx-down-arrow-circle"></i> Record Incoming Funds
                    </button>
                  </form>
                )}

                {trustStep === "processing" && (
                  <div className="flex flex-col items-center gap-5 py-12 text-center">
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 rounded-full border-4 border-emerald-100"></div>
                      <div className="absolute inset-0 rounded-full border-4 border-t-emerald-600 animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <i className="bx bx-bank text-2xl text-emerald-600"></i>
                      </div>
                    </div>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">Recording incoming funds…</p>
                  </div>
                )}

                {trustStep === "done" && (
                  <div className="flex flex-col items-center gap-5 py-8 text-center">
                    <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
                      <i className="bx bx-check-circle text-5xl text-emerald-500"></i>
                    </div>
                    <div>
                      <p className="text-2xl font-extrabold text-gray-900 dark:text-white">Funds Recorded</p>
                      <p className="text-sm text-gray-500 dark:text-white/50 mt-1">Incoming funds added to trust account.</p>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl py-6 px-8 w-full max-w-xs">
                      <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">Recorded</p>
                      <p className="text-4xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">{fmtRWF(trustRecorded)}</p>
                      <p className="text-xs text-emerald-500 mt-1">Ref: {trustRef} · {trustSource}</p>
                    </div>
                    <div className="flex gap-3 w-full max-w-xs">
                      <button onClick={resetTrust} className="flex-1 bg-emerald-600 text-white rounded-xl py-2.5 font-semibold hover:bg-emerald-700 transition text-sm">Record More</button>
                      <button onClick={() => setTab("monitor")} className="border border-gray-200 dark:border-defaultborder/20 text-gray-700 dark:text-white rounded-xl px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-bodybg transition">Monitor</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                DISTRIBUTE TAB
            ══════════════════════════════════════════════════════════════ */}
            {tab === "distribute" && caps.canDistribute && (
              <div className="max-w-2xl mx-auto space-y-6">

                {/* ── Header + balance pill ─────────────────────────────── */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-gray-800 dark:text-white">
                      {role === "agent" ? "Transfer Float to Another Agent" : "Distribute Float"}
                    </h2>
                    <p className="text-sm text-gray-400 dark:text-white/50 mt-0.5">
                      {role === "agent"
                        ? "You have excess float and want cash? Transfer your float to another agent — they give you cash in return."
                        : "Select who you are distributing to, then choose the recipient."}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 rounded-xl px-4 py-2.5 flex-shrink-0">
                    <i className="bx bx-wallet text-indigo-600 text-lg"></i>
                    <div>
                      <p className="text-xs text-indigo-600 font-medium">{isFinanceOrAdmin ? "Trust Account" : "Your Balance"}</p>
                      <p className="text-base font-extrabold text-indigo-800 dark:text-indigo-300">{fmtRWF(distBalance)}</p>
                    </div>
                    {caps.canTrust && (
                      <button type="button" onClick={() => setTab("trust")} className="text-xs text-indigo-600 font-semibold hover:underline ml-2">Top Up →</button>
                    )}
                    {caps.canBuy && !isFinanceOrAdmin && (
                      <button type="button" onClick={() => setTab("buy")} className="text-xs text-indigo-600 font-semibold hover:underline ml-2">Buy →</button>
                    )}
                  </div>
                </div>

                {/* ── Recipient type selector ───────────────────────────── */}
                {availableRecipientTypes.length > 1 && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 dark:text-white/40 uppercase tracking-wider mb-2">Distribute To</p>
                    <div className="flex flex-wrap gap-2">
                      {availableRecipientTypes.map(rt => (
                        <button key={rt.key} type="button"
                          onClick={() => setDistRecipientType(rt.key)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-semibold transition ${distRecipientType === rt.key ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" : "border-gray-200 dark:border-defaultborder/20 text-gray-600 dark:text-white/60 hover:border-gray-300 dark:hover:border-defaultborder/40"}`}>
                          <i className={rt.icon}></i>
                          {rt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Recipient list ────────────────────────────────────── */}
                {computedRecipients.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <i className="bx bx-group text-4xl mb-3 block"></i>
                    <p className="text-sm">No recipients found in your scope.</p>
                  </div>
                ) : (
                  <form onSubmit={handleDistSubmit} className="space-y-5">

                    {/* Step 1: Pick recipient */}
                    <div>
                      <label className="block text-xs font-bold text-gray-400 dark:text-white/40 uppercase tracking-wider mb-2">
                        1 · Select {availableRecipientTypes.find(t => t.key === distRecipientType)?.label ?? "Recipient"}
                      </label>

                      {/* Card grid for TC / Champion; searchable list for Agent */}
                      {distRecipientType === "agent" ? (
                        <>
                          <select
                            value={distForm.recipientId}
                            onChange={e => setDistForm(f => ({ ...f, recipientId: e.target.value }))}
                            className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
                            required>
                            <option value="">Choose agent…</option>
                            {computedRecipients.map(r => (
                              <option key={r.id} value={r.id}>
                                {r.name} — {r.code} · {fmtRWF(r.floatBalance)}
                              </option>
                            ))}
                          </select>

                          {/* Agent card preview */}
                          {selectedEntry && distRecipientType === "agent" && (
                            <div className="mt-3 bg-gray-50 dark:bg-bodybg border border-gray-200 dark:border-defaultborder/10 rounded-xl p-4 flex items-center gap-4">
                              <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                                <span className="text-indigo-700 font-bold text-sm">
                                  {selectedEntry.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 dark:text-white">{selectedEntry.name}</p>
                                <p className="text-xs text-gray-500 dark:text-white/50">
                                  <span className="font-mono font-semibold text-indigo-600">{selectedEntry.code}</span>
                                  {" · "}{selectedEntry.subtitle}
                                </p>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className={`text-sm font-bold ${selectedEntry.floatBalance < 10000 ? "text-red-600" : "text-green-600"}`}>
                                  {fmtRWF(selectedEntry.floatBalance)}
                                </p>
                                <p className="text-xs text-gray-400">current float</p>
                                {selectedEntry.status && (
                                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold mt-1 inline-block ${selectedEntry.status === "active" ? "bg-green-100 text-green-700" : selectedEntry.status === "inactive" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                                    {selectedEntry.status}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        /* Card grid for TC / Champion */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                          {computedRecipients.map(r => (
                            <button key={r.id} type="button"
                              onClick={() => setDistForm(f => ({ ...f, recipientId: r.id }))}
                              className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition ${distForm.recipientId === r.id ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" : "border-gray-200 dark:border-defaultborder/20 hover:border-indigo-300 hover:bg-gray-50 dark:hover:bg-bodybg"}`}>
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm ${distForm.recipientId === r.id ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600 dark:bg-bodybg dark:text-white/60"}`}>
                                {r.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{r.name}</p>
                                <p className="text-xs text-gray-400 font-mono">{r.code}</p>
                                <p className="text-xs text-gray-500 dark:text-white/50 truncate">{r.subtitle}</p>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className={`text-xs font-bold ${r.floatBalance < 20000 ? "text-red-600" : "text-green-600"}`}>{fmtRWF(r.floatBalance)}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Step 2: Amount */}
                    <div>
                      <label className="block text-xs font-bold text-gray-400 dark:text-white/40 uppercase tracking-wider mb-2">2 · Amount</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">RWF</span>
                        <input type="number" value={distForm.amount} onChange={e => setDistForm(f => ({ ...f, amount: e.target.value }))}
                          placeholder="0" min="1"
                          className={`w-full border rounded-xl pl-14 pr-4 py-3 text-xl font-bold focus:ring-2 focus:outline-none dark:bg-bodybg dark:text-white ${distErr ? "border-red-400 focus:ring-red-300" : "border-gray-300 dark:border-defaultborder/20 focus:ring-indigo-300 focus:border-indigo-400"}`}
                          required />
                      </div>
                      {distErr && <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1"><i className="bx bx-error-circle"></i> {distErr}</p>}
                      <QuickAmounts current={parsedDist} onSelect={v => setDistForm(f => ({ ...f, amount: String(v) }))} />

                      {parsedDist > 0 && !distErr && selectedEntry && (
                        <div className="mt-3 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 rounded-xl px-4 py-3 space-y-1.5">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500 dark:text-white/50">Sending to</span>
                            <span className="font-semibold text-gray-800 dark:text-white">{selectedEntry.name}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500 dark:text-white/50">Amount</span>
                            <span className="font-bold text-indigo-700 dark:text-indigo-300">{fmtRWF(parsedDist)}</span>
                          </div>
                          <div className="flex justify-between text-sm border-t border-indigo-100 dark:border-indigo-500/30 pt-1.5">
                            <span className="text-gray-500 dark:text-white/50">Balance after</span>
                            <span className="font-semibold text-green-600">{fmtRWF(selectedEntry.floatBalance + parsedDist)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 3: PIN */}
                    <div>
                      <label className="block text-xs font-bold text-gray-400 dark:text-white/40 uppercase tracking-wider mb-2">3 · Authorisation PIN</label>
                      <input type="password" value={distForm.pin} onChange={e => setDistForm(f => ({ ...f, pin: e.target.value }))}
                        placeholder="Enter your PIN" maxLength={6}
                        className="w-full border border-gray-300 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-xl px-4 py-2.5 text-sm tracking-widest focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
                        required />
                    </div>

                    <button type="submit"
                      disabled={!distForm.recipientId || parsedDist < 1 || !!distErr || !distForm.pin.trim() || isDistributing}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed">
                      {isDistributing
                        ? <><i className="bx bx-loader-alt animate-spin"></i> Transferring…</>
                        : <><i className="bx bx-transfer-alt"></i> Review Transfer</>}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                MONITOR TAB
            ══════════════════════════════════════════════════════════════ */}
            {tab === "monitor" && caps.canMonitor && (
              <div className="space-y-5">
                {lowFloat.length > 0 && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <i className="bx bx-error-circle text-red-500 text-xl"></i>
                      <p className="font-semibold text-red-700 dark:text-red-400">{lowFloat.length} agents below RWF 20,000</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {lowFloat.map(a => (
                        <div key={a.id} className="bg-white dark:bg-bodybg2 rounded-lg p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                            <p className="text-xs text-gray-400 font-mono">{a.id}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-red-600 font-bold text-sm">{fmtRWF(a.floatBalance)}</span>
                            {caps.canDistribute && (
                              <button
                                onClick={() => { setDistRecipientType("agent"); setDistForm(f => ({ ...f, recipientId: a.id })); setTab("distribute"); }}
                                className="text-xs bg-indigo-600 text-white px-2 py-1 rounded-lg font-semibold hover:bg-indigo-700 transition">
                                Distribute
                              </button>
                            )}
                            {caps.canTrust && (
                              <button
                                onClick={() => setTab("trust")}
                                className="text-xs bg-emerald-600 text-white px-2 py-1 rounded-lg font-semibold hover:bg-emerald-700 transition">
                                Top Up
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                  <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Float Balances</h3>
                  <div className="space-y-4">
                    {[...monitorAgents].sort((a, b) => b.floatBalance - a.floatBalance).map(a => {
                      const max = Math.max(...monitorAgents.map(x => x.floatBalance), 1);
                      const pct = (a.floatBalance / max) * 100;
                      const sec = state.sectors.find(s => s.id === a.sectorId);
                      return (
                        <div key={a.id} className="flex items-center gap-3">
                          <div className="w-44 flex-shrink-0 min-w-0">
                            <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                            <p className="text-xs text-gray-400 font-mono">{a.id} · {sec?.name}</p>
                          </div>
                          <div className="flex-1">
                            <div className="h-2 bg-gray-100 dark:bg-bodybg rounded-full">
                              <div className={`h-2 rounded-full transition-all ${a.floatBalance < 10000 ? "bg-red-400" : a.floatBalance < 30000 ? "bg-yellow-400" : "bg-indigo-500"}`}
                                style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                          <span className={`text-sm font-semibold w-28 text-right flex-shrink-0 ${a.floatBalance < 10000 ? "text-red-600" : "text-gray-800 dark:text-white"}`}>
                            {fmtRWF(a.floatBalance)}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${a.status === "active" ? "bg-green-100 text-green-700" : a.status === "inactive" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                            {a.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                HISTORY TAB
            ══════════════════════════════════════════════════════════════ */}
            {tab === "history" && (
              <div>
                {historyTx.length === 0 ? (
                  <div className="text-center py-16 text-gray-400">
                    <i className="bx bx-receipt text-5xl mb-3 block"></i>
                    <p className="text-sm">No float transactions yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                          <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                          {["Ref", "Agent", "Type", "Amount", "Status", "Date"].map(h => (
                            <th key={h} className="pb-2 font-semibold text-gray-500 dark:text-white/50 text-xs">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {historyTx.map((tx, index) => {
                          const typeLabel = tx.type === "float_purchase" ? "Float Purchase" : "Distribution";
                          const typeColor = tx.type === "float_purchase" ? "bg-indigo-100 text-indigo-700" : "bg-teal-100 text-teal-700";
                          const statusColor: Record<string, string> = {
                            completed: "text-green-600 bg-green-50",
                            pending:   "text-yellow-600 bg-yellow-50",
                            failed:    "text-red-600 bg-red-50",
                          };
                          return (
                            <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                              <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, historyTx.length || 1)}</td>
                              <td className="py-3 font-mono text-xs text-gray-400">{tx.id}</td>
                              <td className="py-3">
                                <p className="font-medium text-gray-800 dark:text-white">{tx.agentName}</p>
                                <p className="text-xs text-gray-400 font-mono">{tx.agentId}</p>
                              </td>
                              <td className="py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${typeColor}`}>{typeLabel}</span>
                              </td>
                              <td className="py-3 font-semibold text-gray-800 dark:text-white">{fmtRWF(tx.amount)}</td>
                              <td className="py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor[tx.status] ?? "bg-gray-100 text-gray-600"}`}>{tx.status}</span>
                              </td>
                              <td className="py-3 text-xs text-gray-400">
                                {new Date(tx.date).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default FloatManagement;
