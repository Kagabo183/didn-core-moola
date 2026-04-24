import { FC, Fragment, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

const FLOAT_THRESHOLD = 20_000;

const TX_TYPE_LABEL: Record<string, string> = {
  cash_in:            "Customer Deposit",
  cash_out:           "Customer Withdrawal",
  float_purchase:     "Float Purchase",
  float_loan:         "Float Loan",
  float_distribution: "Float Received",
};

const TX_TYPE_ICON: Record<string, string> = {
  cash_in:            "bx bx-trending-up",
  cash_out:           "bx bx-trending-down",
  float_purchase:     "bx bx-wallet-alt",
  float_loan:         "bx bx-money-withdraw",
  float_distribution: "bx bx-transfer-alt",
};

const STATUS_DOT: Record<string, string> = {
  completed: "bg-green-400",
  pending:   "bg-yellow-400",
  failed:    "bg-red-400",
};

const AgentWorkspace: FC = () => {
  const navigate = useNavigate();
  const base = import.meta.env.BASE_URL;
  const { user } = useAuth();
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);
  const [txTypeFilter, setTxTypeFilter] = useState<"all" | "cash_in" | "cash_out" | "float_purchase" | "float_loan" | "float_distribution">("all");
  const [txStatusFilter, setTxStatusFilter] = useState<"all" | "completed" | "pending" | "failed">("all");
  const [txSearch, setTxSearch] = useState("");

  // Find the agent from demoStore by agentId (falls back to first agent for demo)
  const myAgent = useMemo(() =>
    state.agents.find(a => a.id === user?.agentId) ?? state.agents[0]
  , [state.agents, user?.agentId]);

  const rangeTx = useMemo(
    () => filterByAdminRange(
      myAgent?.id ? state.transactions.filter((transaction) => transaction.agentId === myAgent.id) : state.transactions,
      selectedRange,
      (transaction) => transaction.date,
    ),
    [myAgent?.id, selectedRange, state.transactions],
  );
  const filteredTx = useMemo(() => {
    const query = txSearch.trim().toLowerCase();
    return rangeTx.filter((transaction) => {
      const typeMatch = txTypeFilter === "all" || transaction.type === txTypeFilter;
      const statusMatch = txStatusFilter === "all" || transaction.status === txStatusFilter;
      const searchMatch = query === ""
        || transaction.id.toLowerCase().includes(query)
        || transaction.description.toLowerCase().includes(query)
        || transaction.agentName.toLowerCase().includes(query);
      return typeMatch && statusMatch && searchMatch;
    });
  }, [rangeTx, txSearch, txStatusFilter, txTypeFilter]);
  const recentTx = filteredTx.slice(0, 8);

  const todayCompleted = rangeTx.filter((transaction) => transaction.status === "completed");
  const todayFailed    = rangeTx.filter((transaction) => transaction.status === "failed");
  const todayVol       = todayCompleted.reduce((sum, transaction) => sum + transaction.amount, 0);
  const weekVol        = todayVol;

  const floatBal   = myAgent?.floatBalance ?? 0;
  const isLowFloat = floatBal < FLOAT_THRESHOLD;

  const QUICK_ACTIONS = [
    { label: "Buy Float",        sub: "Top up your float balance",    icon: "bx bx-plus-circle",    color: "from-blue-500 to-indigo-600",   path: `${base}agent/float`        },
    { label: "View Transactions",sub: "Browse your full history",     icon: "bx bx-receipt",         color: "from-purple-500 to-violet-600", path: `${base}agent/transactions`  },
    { label: "Borrow Float",     sub: "Request a float advance",      icon: "bx bx-money-withdraw",  color: "from-orange-500 to-amber-600",  path: `${base}agent/loans`         },
    { label: "Get Support",      sub: "Report an issue or problem",   icon: "bx bx-support",         color: "from-teal-500 to-green-600",    path: `${base}agent/support`       },
  ];

  return (
    <Fragment>
      <Pageheader currentpage="Business Overview" activepage="My Business" mainpage="Overview" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Use one shared range across agent balances, activity cards, and recent transactions." />

        {/* Low float alert */}
        {isLowFloat && (
          <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl px-5 py-4">
            <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <i className="bx bx-error text-amber-600 text-xl"></i>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Float running low</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                Balance: <strong>{fmtRWF(floatBal)}</strong>. Buy float to keep serving customers without interruption.
              </p>
            </div>
            <button
              onClick={() => navigate(`${base}agent/float`)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition flex-shrink-0"
            >
              Buy Now
            </button>
          </div>
        )}

        {/* Float balance hero */}
        <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-white/70 uppercase tracking-wider">Float Balance</p>
              <p className="text-4xl font-bold mt-1">{fmtRWF(floatBal)}</p>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3">
              <i className="bx bx-wallet-alt text-2xl"></i>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm text-white/80">
            <span className="flex items-center gap-1">
              <i className="bx bx-user text-sm"></i>
              {user?.name ?? myAgent?.name ?? "Agent"}
            </span>
            <span className="flex items-center gap-1">
              <i className="bx bx-id-card text-sm"></i>
              {myAgent?.id ?? user?.agentId ?? "—"}
            </span>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => navigate(`${base}agent/float`)}
              className="flex-1 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl text-sm font-semibold transition text-center"
            >
              Buy Float
            </button>
            <button
              onClick={() => navigate(`${base}agent/transactions`)}
              className="flex-1 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-sm font-semibold transition text-center"
            >
              View History
            </button>
          </div>
        </div>

        {/* Today stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: `${rangeMeta.shortLabel} Transactions`, value: String(rangeTx.length), icon: "bx bx-receipt", bg: "bg-blue-50 dark:bg-blue-500/10", ic: "text-blue-600" },
            { label: `${rangeMeta.shortLabel} Volume`, value: fmtRWF(todayVol), icon: "bx bx-transfer-alt", bg: "bg-green-50 dark:bg-green-500/10", ic: "text-green-600" },
            { label: "Completed", value: String(todayCompleted.length), icon: "bx bx-bar-chart-alt-2", bg: "bg-purple-50 dark:bg-purple-500/10", ic: "text-purple-600" },
            { label: "Failed", value: String(todayFailed.length), icon: "bx bx-error-circle", bg: "bg-red-50 dark:bg-red-500/10", ic: "text-red-600" },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center ${k.ic}`}>
                <i className={`${k.icon} text-lg`}></i>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-5">

          {/* Quick actions */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {QUICK_ACTIONS.map(a => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.path)}
                  className="flex flex-col items-start gap-2 p-4 rounded-xl bg-gradient-to-br text-white shadow-sm hover:shadow-md hover:scale-[1.02] transition-all"
                  style={{ background: `linear-gradient(135deg, var(--tw-gradient-from), var(--tw-gradient-to))` }}
                >
                  <div
                    className="w-full h-full absolute inset-0 rounded-xl opacity-0"
                    style={{ background: `linear-gradient(135deg, ${a.color.includes("blue") ? "#3b82f6,#4f46e5" : a.color.includes("purple") ? "#a855f7,#7c3aed" : a.color.includes("orange") ? "#f97316,#d97706" : "#14b8a6,#16a34a"})` }}
                  />
                  <div className={`relative w-full flex flex-col items-start gap-2 p-0 bg-gradient-to-br ${a.color} rounded-xl p-4 -m-4`}>
                    <i className={`${a.icon} text-2xl text-white`}></i>
                    <div>
                      <p className="text-sm font-semibold text-white">{a.label}</p>
                      <p className="text-xs text-white/70 mt-0.5">{a.sub}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Recent transactions (read-only) */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
              <button
                onClick={() => navigate(`${base}agent/transactions`)}
                className="text-xs text-indigo-600 hover:underline"
              >View all</button>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              <select
                value={txTypeFilter}
                onChange={(event) => setTxTypeFilter(event.target.value as typeof txTypeFilter)}
                className="text-xs border border-gray-200 dark:border-defaultborder/20 rounded-lg px-2 py-1 bg-white dark:bg-bodybg2 text-gray-700 dark:text-white/80"
              >
                <option value="all">All Types</option>
                <option value="cash_in">Customer Deposit</option>
                <option value="cash_out">Customer Withdrawal</option>
                <option value="float_purchase">Float Purchase</option>
                <option value="float_loan">Float Loan</option>
                <option value="float_distribution">Float Received</option>
              </select>
              <select
                value={txStatusFilter}
                onChange={(event) => setTxStatusFilter(event.target.value as typeof txStatusFilter)}
                className="text-xs border border-gray-200 dark:border-defaultborder/20 rounded-lg px-2 py-1 bg-white dark:bg-bodybg2 text-gray-700 dark:text-white/80"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
              <input
                value={txSearch}
                onChange={(event) => setTxSearch(event.target.value)}
                placeholder="Search id or note"
                className="text-xs border border-gray-200 dark:border-defaultborder/20 rounded-lg px-2 py-1 bg-white dark:bg-bodybg2 text-gray-700 dark:text-white/80 flex-1 min-w-[140px]"
              />
            </div>
            {recentTx.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-gray-400">
                <i className="bx bx-receipt text-4xl mb-2"></i>
                <p className="text-sm">No transactions yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTx.map(t => (
                  <div key={t.id} className="flex items-center gap-3 py-1.5 border-b border-gray-50 dark:border-defaultborder/5 last:border-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-100 dark:bg-bodybg`}>
                      <i className={`${TX_TYPE_ICON[t.type] ?? "bx bx-transfer-alt"} text-gray-600 dark:text-white/60`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{TX_TYPE_LABEL[t.type] ?? t.type}</p>
                      <p className="text-xs text-gray-400">{new Date(t.date).toLocaleDateString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{fmtRWF(t.amount)}</p>
                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[t.status]}`}></span>
                        <span className="text-xs text-gray-400 capitalize">{t.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Agent info footer */}
        {myAgent && (
          <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">My Account Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {[
                { label: "Total Volume",   value: fmtRWF(myAgent.totalVolume) },
                { label: "Total Txns",     value: String(myAgent.txCount)     },
                { label: "Float Balance",  value: fmtRWF(myAgent.floatBalance)},
                { label: "Member Since",   value: myAgent.joinDate            },
              ].map(s => (
                <div key={s.label} className="bg-gray-50 dark:bg-bodybg rounded-xl p-3">
                  <p className="text-base font-bold text-gray-900 dark:text-white">{s.value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default AgentWorkspace;
