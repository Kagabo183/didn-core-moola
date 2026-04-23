/**
 * AGENT NETWORK — COMMAND CENTER
 * Purpose: Real-time operational overview of the entire agent network.
 *
 * API hooks (wire when ready):
 *   GET /api/v1/agent/network/summary
 *   GET /api/v1/agent/network/activity-feed
 *   GET /api/v1/agent/alerts?severity=critical
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

// ─── demo data ─────────────────────────────────────────────────────────────
const MOCK_ACTIVITY = [
  { id: 1, time: "2 min ago",  agent: "AGT-0041", event: "Float request approved",        type: "float"    },
  { id: 2, time: "5 min ago",  agent: "AGT-0019", event: "Cash-In transaction completed",  type: "txn"      },
  { id: 3, time: "9 min ago",  agent: "AGT-0087", event: "Low float alert triggered",      type: "alert"    },
  { id: 4, time: "14 min ago", agent: "AGT-0003", event: "KYC document submitted",         type: "kyc"      },
  { id: 5, time: "18 min ago", agent: "AGT-0062", event: "Agent suspended — fraud flag",   type: "issue"    },
  { id: 6, time: "23 min ago", agent: "AGT-0029", event: "Cash-Out transaction completed", type: "txn"      },
  { id: 7, time: "30 min ago", agent: "AGT-0051", event: "Onboarding completed",           type: "lifecycle"},
];

const MOCK_CRITICAL_ALERTS = [
  { id: 1, text: "4 agents have zero transactions in 7+ days",  severity: "high"     },
  { id: 2, text: "AGT-0087 float balance below RWF 5,000",      severity: "critical" },
  { id: 3, text: "3 unresolved issues past SLA deadline",        severity: "high"     },
];

const STAGE_DATA = [
  { label: "Onboarding", count: 2, border: "border-blue-400",   bg: "bg-blue-50",   text: "text-blue-700",   bar: "bg-blue-400"   },
  { label: "Active",     count: 2, border: "border-green-400",  bg: "bg-green-50",  text: "text-green-700",  bar: "bg-green-400"  },
  { label: "Dormant",    count: 1, border: "border-yellow-400", bg: "bg-yellow-50", text: "text-yellow-700", bar: "bg-yellow-400" },
  { label: "Suspended",  count: 1, border: "border-orange-400", bg: "bg-orange-50", text: "text-orange-700", bar: "bg-orange-400" },
  { label: "Deactivated",count: 0, border: "border-red-400",    bg: "bg-red-50",    text: "text-red-700",    bar: "bg-red-400"    },
];
const TOTAL_AGENTS = STAGE_DATA.reduce((s, d) => s + d.count, 0);

const ACTIVITY_BORDER: Record<string, string> = {
  float:     "border-l-blue-500",
  txn:       "border-l-green-500",
  alert:     "border-l-yellow-500",
  kyc:       "border-l-purple-500",
  issue:     "border-l-red-500",
  lifecycle: "border-l-teal-500",
};

const ACTIVITY_DOT: Record<string, string> = {
  float:     "bg-blue-500",
  txn:       "bg-green-500",
  alert:     "bg-yellow-500",
  kyc:       "bg-purple-500",
  issue:     "bg-red-500",
  lifecycle: "bg-teal-500",
};

// ─── KPI cards ─────────────────────────────────────────────────────────────
const KPI_CARDS = [
  { label: "Total Agents",      value: String(TOTAL_AGENTS), sub: "All statuses",      icon: "bx bx-group",        iconBg: "bg-blue-100 text-blue-600",   trend: "+2%",  up: true  },
  { label: "Active Right Now",  value: "2",                  sub: "Transacting today", icon: "bx bx-pulse",        iconBg: "bg-green-100 text-green-600",  trend: "0%",   up: true  },
  { label: "Float in Network",  value: "RWF 109.6k",         sub: "Total balance",     icon: "bx bx-wallet",       iconBg: "bg-purple-100 text-purple-600",trend: "-3%",  up: false },
  { label: "Open Issues",       value: "4",                  sub: "Needs resolution",  icon: "bx bx-error-circle", iconBg: "bg-red-100 text-red-600",      trend: "+1",   up: false },
];

const SECONDARY_CARDS = [
  { label: "Cash-In Today",      value: "RWF 225k",   icon: "bx bx-up-arrow-circle",   bg: "bg-teal-50 text-teal-700",    border: "border-teal-100"   },
  { label: "Cash-Out Today",     value: "RWF 65k",    icon: "bx bx-down-arrow-circle", bg: "bg-orange-50 text-orange-700",border: "border-orange-100" },
  { label: "Commissions (MTD)",  value: "RWF 1,700",  icon: "bx bx-trophy",            bg: "bg-yellow-50 text-yellow-700",border: "border-yellow-100" },
  { label: "Dormant (7d+)",      value: "4",          icon: "bx bx-moon",              bg: "bg-slate-50 text-slate-600",  border: "border-slate-100"  },
];

// ─── Component ─────────────────────────────────────────────────────────────
const AgentOverview: FC = () => {
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [lastRefreshed, setLastRefreshed]   = useState("Just now");

  const handleRefresh = () => {
    setLastRefreshed(new Date().toLocaleTimeString());
  };

  return (
    <Fragment>
      <Pageheader currentpage="Command Center" activepage="Agent Network" mainpage="Command Center" />

      <div className="space-y-5">

        {/* ── Critical alert strip ── */}
        {!alertDismissed && (
          <div className="fk-alert-critical flex items-start gap-3">
            <i className="bx bx-error text-red-500 text-xl flex-shrink-0 mt-0.5"></i>
            <div className="flex-1">
              <p className="font-semibold text-red-700 text-sm mb-2">
                {MOCK_CRITICAL_ALERTS.length} active alerts require attention
              </p>
              <div className="flex flex-wrap gap-2">
                {MOCK_CRITICAL_ALERTS.map((a) => (
                  <span
                    key={a.id}
                    className={`fk-badge ${a.severity === "critical" ? "fk-badge-critical" : "fk-badge-high"}`}
                  >
                    {a.text}
                  </span>
                ))}
              </div>
            </div>
            <button
              onClick={() => setAlertDismissed(true)}
              className="text-gray-400 hover:text-gray-600 text-xl flex-shrink-0 leading-none transition"
              title="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {/* ── KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {KPI_CARDS.map((c) => (
            <div key={c.label} className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${c.iconBg}`}>
                  <i className={`${c.icon} text-xl`}></i>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${c.up ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}>
                  {c.up ? "▲" : "▼"} {c.trend}
                </span>
              </div>
              <p className="text-[26px] font-bold text-[#111827] dark:text-white leading-tight">{c.value}</p>
              <p className="text-sm font-medium text-[#374151] dark:text-zinc-300 mt-1">{c.label}</p>
              <p className="text-xs text-[#6B7280] mt-0.5">{c.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Status pipeline ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <p className="fk-section-title mb-4">Agent Status Pipeline</p>
          <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
            {STAGE_DATA.map((s, i) => (
              <Fragment key={s.label}>
                <div className={`flex-1 min-w-[110px] border rounded-[10px] p-4 text-center ${s.border} ${s.bg} ${s.text}`}>
                  <p className="text-3xl font-bold">{s.count}</p>
                  <div className="mt-2 bg-white bg-opacity-60 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${s.bar}`}
                      style={{ width: TOTAL_AGENTS > 0 ? `${(s.count / TOTAL_AGENTS) * 100}%` : "0%" }}
                    />
                  </div>
                  <p className="text-xs font-semibold mt-1.5">{s.label}</p>
                </div>
                {i < STAGE_DATA.length - 1 && (
                  <div className="flex items-center flex-shrink-0">
                    <i className="bx bx-chevron-right text-xl text-gray-300"></i>
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5">
          {/* ── Left column ── */}
          <div className="col-span-12 lg:col-span-8 space-y-5">
            {/* Secondary KPI row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {SECONDARY_CARDS.map((c) => (
                <div key={c.label} className={`rounded-[14px] border p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_4px_12px_rgba(0,0,0,0.05)] ${c.bg} ${c.border}`}>
                  <i className={`${c.icon} text-2xl mb-2 block`}></i>
                  <p className="text-xl font-bold">{c.value}</p>
                  <p className="text-xs font-semibold leading-tight mt-0.5">{c.label}</p>
                </div>
              ))}
            </div>

            {/* Float health bar */}
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex items-center justify-between mb-5">
                <p className="fk-section-title">Float Health Distribution</p>
                <span className="text-xs text-[#9CA3AF]">By agent count</span>
              </div>
              <div className="space-y-4">
                {[
                  { label: "Healthy (> RWF 50k)",  pct: 60, color: "bg-green-500",  textColor: "text-green-600" },
                  { label: "Low (RWF 5k–50k)",     pct: 25, color: "bg-yellow-400", textColor: "text-yellow-600" },
                  { label: "Critical (< RWF 5k)",  pct: 10, color: "bg-red-500",    textColor: "text-red-600"   },
                  { label: "Zero balance",          pct: 5,  color: "bg-gray-300",   textColor: "text-gray-500"  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3">
                    <span className="w-40 text-xs font-medium text-[#6B7280] flex-shrink-0">{row.label}</span>
                    <div className="flex-1 fk-progress-track h-2 overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full ${row.color} transition-all duration-700`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className={`text-xs font-bold w-8 text-right flex-shrink-0 ${row.textColor}`}>{row.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Activity feed ── */}
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] flex flex-col h-full">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#F5F5F5] dark:border-zinc-700">
                <div className="flex items-center gap-2.5">
                  <p className="font-semibold text-[#111827] dark:text-white text-sm">Live Activity Feed</p>
                  <span className="fk-badge fk-badge-success">● Live</span>
                </div>
                <button
                  onClick={handleRefresh}
                  title="Refresh feed"
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-[#9CA3AF] hover:text-blue-600 hover:bg-blue-50 transition"
                >
                  <i className="bx bx-refresh text-lg"></i>
                </button>
              </div>

              <ul className="flex-1 divide-y divide-[#F5F5F5] overflow-y-auto">
                {MOCK_ACTIVITY.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-start gap-3 px-4 py-3 border-l-[3px] hover:bg-[#F8FAFF] dark:hover:bg-zinc-800/50 transition cursor-pointer ${ACTIVITY_BORDER[item.type] ?? "border-l-gray-200"}`}
                  >
                    <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${ACTIVITY_DOT[item.type] ?? "bg-gray-400"}`}></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#374151] dark:text-zinc-200 truncate">{item.event}</p>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">{item.agent} · {item.time}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="px-5 py-3 border-t border-[#F5F5F5] dark:border-zinc-700">
                <p className="text-xs text-[#9CA3AF] text-center">Refreshed: {lastRefreshed}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AgentOverview;
