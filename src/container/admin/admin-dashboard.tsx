/**
 * ADMIN DASHBOARD
 *
 * System-wide overview for the admin role.
 * All data shown is mock / will be wired to real admin APIs when available.
 */
import { FC, Fragment } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

const fmtRWF = (n: number) => `RWF ${n.toLocaleString()}`;

const KPI_DATA = [
  { label:"Total Users",        value:"1,248",           sub:"+12 this week",    icon:"bx bx-group",         bg:"bg-blue-50 dark:bg-blue-500/10",    ic:"text-blue-600"   },
  { label:"Active Agents",      value:"342",             sub:"96% uptime",       icon:"bx bx-user-check",    bg:"bg-green-50 dark:bg-green-500/10",  ic:"text-green-600"  },
  { label:"KYC Pending",        value:"28",              sub:"Awaiting review",  icon:"bx bx-id-card",       bg:"bg-yellow-50 dark:bg-yellow-500/10",ic:"text-yellow-600" },
  { label:"Fraud Alerts",       value:"5",               sub:"3 high priority",  icon:"bx bx-shield-x",     bg:"bg-red-50 dark:bg-red-500/10",      ic:"text-red-600"    },
  { label:"System Float",       value:fmtRWF(8_450_000), sub:"Across all agents",icon:"bx bx-wallet-alt",   bg:"bg-purple-50 dark:bg-purple-500/10",ic:"text-purple-600" },
  { label:"Total Volume (30d)", value:fmtRWF(92_400_000),sub:"All transactions", icon:"bx bx-transfer-alt", bg:"bg-indigo-50 dark:bg-indigo-500/10",ic:"text-indigo-600" },
];

const RECENT_ACTIVITY = [
  { time:"10:42", event:"New user registered",         actor:"System",            type:"info"    },
  { time:"10:38", event:"KYC submitted by AGT-1005",   actor:"AGT-1005",          type:"info"    },
  { time:"10:31", event:"Fraud alert triggered",       actor:"AGT-0033",          type:"warning" },
  { time:"10:14", event:"Loan approved",               actor:"Admin",             type:"success" },
  { time:"09:58", event:"Agent suspended: AGT-0066",   actor:"Admin",             type:"error"   },
  { time:"09:40", event:"Float distributed RWF 50k",   actor:"AGT-MA-001",        type:"info"    },
  { time:"09:12", event:"KYC rejected: missing docs",  actor:"Admin",             type:"warning" },
];

const TYPE_DOT: Record<string, string> = {
  info:    "bg-blue-400",
  warning: "bg-yellow-400",
  success: "bg-green-400",
  error:   "bg-red-400",
};

const QUICK_LINKS = [
  { label:"Review KYC Queue",    path:"admin/kyc",       icon:"bx bx-id-card",     color:"text-yellow-600 bg-yellow-50 dark:bg-yellow-500/10"  },
  { label:"View Fraud Alerts",   path:"admin/fraud",     icon:"bx bx-shield-x",    color:"text-red-600 bg-red-50 dark:bg-red-500/10"           },
  { label:"Manage Users",        path:"admin/users",     icon:"bx bx-user-pin",    color:"text-blue-600 bg-blue-50 dark:bg-blue-500/10"        },
  { label:"View Reports",        path:"admin/reports",   icon:"bx bx-bar-chart-alt-2", color:"text-purple-600 bg-purple-50 dark:bg-purple-500/10"},
  { label:"Audit Log",           path:"admin/audit",     icon:"bx bx-file-find",   color:"text-gray-600 bg-gray-50 dark:bg-zinc-700"           },
  { label:"Manage Loans",        path:"admin/loans",     icon:"bx bx-money",       color:"text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10"},
];

const AdminDashboard: FC = () => (
  <Fragment>
    <Pageheader currentpage="Dashboard" activepage="System" mainpage="Dashboard" />

    <div className="p-4 md:p-6 space-y-6">

      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {KPI_DATA.map(k => (
          <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
            <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-3 ${k.ic}`}>
              <i className={`${k.icon} text-lg`}></i>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
            <p className="text-xs font-medium text-gray-700 dark:text-white/70 mt-0.5">{k.label}</p>
            <p className="text-xs text-gray-400 dark:text-white/40 mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">

        {/* ── Quick actions ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_LINKS.map(l => (
              <a
                key={l.label}
                href={`${import.meta.env.BASE_URL}${l.path}`}
                className={`flex items-center gap-3 p-3 rounded-xl transition hover:opacity-80 ${l.color}`}
              >
                <i className={`${l.icon} text-xl flex-shrink-0`}></i>
                <span className="text-sm font-medium leading-tight">{l.label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* ── Recent activity ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {RECENT_ACTIVITY.map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-xs text-gray-400 dark:text-zinc-500 w-10 flex-shrink-0 mt-0.5">{a.time}</span>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${TYPE_DOT[a.type]}`}></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 dark:text-white leading-tight">{a.event}</p>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{a.actor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </Fragment>
);

export default AdminDashboard;
