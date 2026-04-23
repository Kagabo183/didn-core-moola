import { FC, Fragment } from "react";
import { Link } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";

const fmt = (n: number) => `RWF ${n.toLocaleString()}`;

const FLOAT_BALANCE   = 22000;
const FLOAT_THRESHOLD = 10000;

const TODAY_STATS = [
  { label: "Cash-In",          value: fmt(45000), icon: "bx bx-trending-up",      bg: "bg-emerald-50 dark:bg-emerald-900/20",  ic: "text-emerald-600", border: "border-emerald-100 dark:border-emerald-800" },
  { label: "Cash-Out",         value: fmt(28000), icon: "bx bx-trending-down",     bg: "bg-orange-50 dark:bg-orange-900/20",    ic: "text-orange-600",  border: "border-orange-100 dark:border-orange-800" },
  { label: "Transactions",     value: "14",       icon: "bx bx-receipt",           bg: "bg-blue-50 dark:bg-blue-900/20",        ic: "text-blue-600",    border: "border-blue-100 dark:border-blue-800" },
  { label: "Failed",           value: "1",        icon: "bx bx-error-circle",      bg: "bg-red-50 dark:bg-red-900/20",          ic: "text-red-500",     border: "border-red-100 dark:border-red-800" },
];

const RECENT_ACTIVITY = [
  { id: "TXN-9A2F", type: "cash-in",  amount: 15000, phone: "+250 788 001 001", time: "9:15 AM", status: "completed" },
  { id: "TXN-8B1C", type: "cash-out", amount: 8000,  phone: "+250 788 001 002", time: "8:50 AM", status: "completed" },
  { id: "TXN-7D3E", type: "cash-in",  amount: 5000,  phone: "+250 788 001 003", time: "8:10 AM", status: "pending"   },
  { id: "TXN-6E4D", type: "cash-out", amount: 12000, phone: "+250 788 001 004", time: "7:45 AM", status: "failed"    },
  { id: "TXN-5F5A", type: "cash-in",  amount: 20000, phone: "+250 788 001 005", time: "7:30 AM", status: "completed" },
];

const QUICK_ACTIONS = [
  { label: "Accept Deposit",  sub: "Customer pays in cash",      icon: "bx bx-log-in-circle",   color: "from-emerald-500 to-teal-600",    to: "float",  tab: "cash-in"  },
  { label: "Pay Withdrawal",  sub: "Customer receives cash",     icon: "bx bx-log-out-circle",  color: "from-orange-500 to-amber-600",    to: "float",  tab: "cash-out" },
  { label: "Top Up Float",    sub: "Add money to your account",  icon: "bx bx-plus-circle",     color: "from-blue-500 to-indigo-600",     to: "float",  tab: "buy-float"},
  { label: "Borrow Float",    sub: "Request a float advance",    icon: "bx bx-money-withdraw",  color: "from-purple-500 to-violet-600",   to: "loans",  tab: ""         },
];

const ROLE_LABEL: Record<string, string> = {
  sub_agent:    "Agent",
  agent:        "Sector Champion",
  master_agent: "Territory Coordinator",
  admin:        "Administrator",
};

const AgentWorkspace: FC = () => {
  const { user } = useAuth();
  const roleLabel = ROLE_LABEL[user?.role ?? ""] ?? "Agent";
  const isLowFloat = FLOAT_BALANCE < FLOAT_THRESHOLD;

  return (
    <Fragment>
      <Pageheader currentpage="Business Overview" activepage="My Workspace" mainpage="Overview" />

      <div className="space-y-5">

        {/* ── Low float alert ── */}
        {isLowFloat && (
          <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-2xl px-5 py-4">
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
              <i className="bx bx-error text-amber-600 text-lg"></i>
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Your float is running low</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                Current balance is {fmt(FLOAT_BALANCE)}. Top up to keep serving customers without interruption.
              </p>
            </div>
            <Link
              to={`${import.meta.env.BASE_URL}agent/float`}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition"
            >
              Top Up Now
            </Link>
          </div>
        )}

        {/* ── Welcome + Float balance ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Greeting card */}
          <div className="lg:col-span-2 bg-gradient-to-br from-primary via-indigo-600 to-purple-700 rounded-[18px] p-6 text-white shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium uppercase tracking-wider mb-1">{roleLabel}</p>
                <h1 className="text-2xl font-extrabold leading-tight">
                  Good morning, {user?.name?.split(" ")[0] ?? "Agent"}
                </h1>
                <p className="text-sm text-white/60 mt-1">Here's what's happening in your business today.</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center">
                <i className="bx bx-store text-2xl text-white"></i>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={`${import.meta.env.BASE_URL}agent/float`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur text-white text-sm font-semibold transition"
              >
                <i className="bx bx-log-in-circle text-base"></i> Accept Deposit
              </Link>
              <Link
                to={`${import.meta.env.BASE_URL}agent/float`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur text-white text-sm font-semibold transition"
              >
                <i className="bx bx-log-out-circle text-base"></i> Pay Withdrawal
              </Link>
            </div>
          </div>

          {/* Float balance card */}
          <div className={`rounded-[18px] border-2 p-6 flex flex-col justify-between shadow-sm ${
            isLowFloat
              ? "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-700"
              : "bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-700"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isLowFloat ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"
              }`}>
                <i className="bx bx-wallet-alt text-xl"></i>
              </div>
              {isLowFloat && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">Low</span>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-zinc-400 uppercase tracking-wider">Float Balance</p>
              <p className={`text-3xl font-extrabold mt-1 ${isLowFloat ? "text-amber-700 dark:text-amber-300" : "text-gray-900 dark:text-white"}`}>
                {fmt(FLOAT_BALANCE)}
              </p>
              <p className="text-xs text-gray-400 mt-1">Minimum recommended: {fmt(FLOAT_THRESHOLD)}</p>
            </div>
            <div className="mt-4">
              <div className="w-full bg-gray-100 dark:bg-zinc-700 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${isLowFloat ? "bg-amber-400" : "bg-blue-500"}`}
                  style={{ width: `${Math.min(100, (FLOAT_BALANCE / FLOAT_THRESHOLD) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>0</span>
                <span>{Math.round((FLOAT_BALANCE / FLOAT_THRESHOLD) * 100)}% of minimum</span>
              </div>
            </div>
            <Link
              to={`${import.meta.env.BASE_URL}agent/float`}
              className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              <i className="bx bx-plus-circle"></i> Top Up Float
            </Link>
          </div>
        </div>

        {/* ── Today's summary ── */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-3">Today's Summary</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {TODAY_STATS.map(s => (
              <div key={s.label} className={`${s.bg} border ${s.border} rounded-[14px] p-4 flex items-center gap-4`}>
                <div className={`w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0 ${s.ic}`}>
                  <i className={`${s.icon} text-xl`}></i>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">{s.value}</p>
                  <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Quick actions ── */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_ACTIONS.map(a => (
              <Link
                key={a.label}
                to={`${import.meta.env.BASE_URL}agent/${a.to}`}
                className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-700 rounded-[14px] p-5 hover:border-blue-200 dark:hover:border-blue-700 hover:shadow-md transition-all cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center mb-4 shadow-sm group-hover:scale-105 transition-transform`}>
                  <i className={`${a.icon} text-xl text-white`}></i>
                </div>
                <p className="text-sm font-bold text-gray-800 dark:text-white">{a.label}</p>
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{a.sub}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Recent activity ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-700 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">Recent Activity</h2>
            <Link
              to={`${import.meta.env.BASE_URL}agent/transactions`}
              className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1"
            >
              View all <i className="bx bx-chevron-right text-base leading-none"></i>
            </Link>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-zinc-800">
            {RECENT_ACTIVITY.map(tx => (
              <div key={tx.id} className="px-5 py-3.5 flex items-center gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  tx.type === "cash-in" ? "bg-emerald-100 text-emerald-600" : "bg-orange-100 text-orange-600"
                }`}>
                  <i className={`text-base ${tx.type === "cash-in" ? "bx bx-trending-up" : "bx bx-trending-down"}`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white capitalize">
                    {tx.type === "cash-in" ? "Customer Deposit" : "Customer Withdrawal"}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 truncate">{tx.phone} · {tx.time}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-sm font-bold ${tx.type === "cash-in" ? "text-emerald-600" : "text-orange-600"}`}>
                    {tx.type === "cash-in" ? "+" : "-"}{fmt(tx.amount)}
                  </p>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    tx.status === "completed" ? "bg-green-100 text-green-600" :
                    tx.status === "pending"   ? "bg-yellow-100 text-yellow-700" :
                    "bg-red-100 text-red-600"
                  }`}>
                    {tx.status === "completed" ? "Done" : tx.status === "pending" ? "Pending" : "Failed"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Smart insight ── */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-800 rounded-[14px] p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
            <i className="bx bx-bulb text-blue-600 text-xl"></i>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-blue-800 dark:text-blue-300">Business Insight</p>
            <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
              You processed <strong>14 transactions</strong> today — your average is 11. Keep it up!
              Consider topping up your float before peak hours (12PM–3PM) to avoid interruptions.
            </p>
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AgentWorkspace;
