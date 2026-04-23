/**
 * AGENT NETWORK — ALERTS & MONITORING
 * Purpose: Real-time alert feed, system health monitoring, and threshold
 * configuration display.
 *
 * API hooks (wire when ready):
 *   GET  /api/v1/agent/alerts
 *   POST /api/v1/agent/alerts/{id}/resolve
 *   GET  /api/v1/agent/monitoring/health
 *   GET  /api/v1/agent/monitoring/thresholds
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

type AlertSeverity = "critical" | "high" | "medium" | "low";
type AlertType = "low-float" | "no-transactions" | "kyc-expiry" | "suspicious-activity" | "failed-txn" | "threshold-breach" | "system";

interface Alert {
  id:        string;
  type:      AlertType;
  severity:  AlertSeverity;
  agent:     string;
  agentName: string;
  message:   string;
  time:      string;
  source:    "system" | "manual";
  resolved:  boolean;
}

const DEMO_ALERTS: Alert[] = [
  { id:"ALT-001", type:"low-float",          severity:"critical", agent:"AGT-0031", agentName:"Claude Ntaganda",   message:"Float balance is RWF 0. Agent cannot process transactions.",                       time:"Just now",    source:"system", resolved:false },
  { id:"ALT-002", type:"suspicious-activity", severity:"critical", agent:"AGT-0005", agentName:"Eric Ndayishimiye", message:"3 consecutive large failed transactions from unusual location.",                   time:"2 min ago",   source:"system", resolved:false },
  { id:"ALT-003", type:"no-transactions",    severity:"high",     agent:"AGT-0087", agentName:"Amina Ndahayo",     message:"No transactions recorded in 15 days. Agent may have discontinued operations.",     time:"5 min ago",   source:"system", resolved:false },
  { id:"ALT-004", type:"kyc-expiry",         severity:"high",     agent:"AGT-0006", agentName:"Diane Mukamana",    message:"National ID expired 3 days ago. Account suspension scheduled in 24 hours.",        time:"18 min ago",  source:"system", resolved:false },
  { id:"ALT-005", type:"failed-txn",         severity:"medium",   agent:"AGT-0041", agentName:"Jean Bosco",        message:"Transaction failure rate exceeded 40% in last hour (4/10 failed).",                 time:"32 min ago",  source:"system", resolved:false },
  { id:"ALT-006", type:"threshold-breach",   severity:"medium",   agent:"AGT-0019", agentName:"Solange Ingabire",  message:"Daily transaction volume exceeded RWF 5M limit. Requires compliance review.",       time:"1 hour ago",  source:"manual", resolved:false },
  { id:"ALT-007", type:"low-float",          severity:"low",      agent:"AGT-0055", agentName:"Beata Uwimana",     message:"Float balance approaching minimum threshold. Consider scheduling a top-up soon.",   time:"2 hours ago", source:"system", resolved:false },
  { id:"ALT-008", type:"system",             severity:"low",      agent:"—",         agentName:"System",            message:"Scheduled maintenance window in 2 hours (02:00–04:00). No agent impact expected.", time:"3 hours ago", source:"system", resolved:true  },
];

const SEVERITY_CONFIG: Record<AlertSeverity, { badge: string; leftBorder: string; icon: string; dot: string }> = {
  critical: { badge:"bg-red-100 text-red-700 border border-red-200",       leftBorder:"border-l-red-500",    icon:"bx bx-error-circle", dot:"bg-red-500"    },
  high:     { badge:"bg-orange-100 text-orange-700 border border-orange-200", leftBorder:"border-l-orange-500", icon:"bx bx-error",        dot:"bg-orange-500" },
  medium:   { badge:"bg-yellow-100 text-yellow-700 border border-yellow-200", leftBorder:"border-l-yellow-400", icon:"bx bx-info-circle",  dot:"bg-yellow-400" },
  low:      { badge:"bg-blue-100 text-blue-700 border border-blue-200",      leftBorder:"border-l-blue-400",   icon:"bx bx-bell",         dot:"bg-blue-400"   },
};

const TYPE_ICON: Record<AlertType, string> = {
  "low-float":           "bx bx-wallet",
  "no-transactions":     "bx bx-transfer-alt",
  "kyc-expiry":          "bx bx-id-card",
  "suspicious-activity": "bx bx-shield-x",
  "failed-txn":          "bx bx-x-circle",
  "threshold-breach":    "bx bx-trending-up",
  "system":              "bx bx-chip",
};

const TYPE_LABELS: Record<AlertType, string> = {
  "low-float":           "Low Float",
  "no-transactions":     "No Transactions",
  "kyc-expiry":          "KYC Expiry",
  "suspicious-activity": "Suspicious Activity",
  "failed-txn":          "Failed Transactions",
  "threshold-breach":    "Threshold Breach",
  "system":              "System",
};

// ─── SVG uptime arc ─────────────────────────────────────────────────────────
const UptimeArc: FC<{ pct: number; color: string }> = ({ pct, color }) => {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" className="flex-shrink-0">
      <circle cx="24" cy="24" r={r} fill="none" stroke="#e5e7eb" strokeWidth="4" />
      <circle
        cx="24" cy="24" r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 24 24)"
        style={{ transition: "stroke-dasharray 0.5s ease" }}
      />
      <text x="24" y="28" textAnchor="middle" fontSize="9" fontWeight="700" fill="#374151">{pct}%</text>
    </svg>
  );
};

const SYSTEM_SERVICES = [
  { name: "Agent API",        status: "online",   latency: "42ms",  uptime: 99.9 },
  { name: "Float Service",    status: "online",   latency: "38ms",  uptime: 99.8 },
  { name: "KYC Verification", status: "online",   latency: "120ms", uptime: 98.5 },
  { name: "Notification Svc", status: "degraded", latency: "450ms", uptime: 94.2 },
  { name: "Analytics Engine", status: "online",   latency: "55ms",  uptime: 99.6 },
];

const AlertsMonitoring: FC = () => {
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "all">("all");
  const [typeFilter,     setTypeFilter]     = useState<AlertType | "all">("all");
  const [showResolved,   setShowResolved]   = useState(false);
  const [resolved,       setResolved]       = useState<string[]>(
    DEMO_ALERTS.filter(a => a.resolved).map(a => a.id)
  );

  const isResolved = (id: string) => resolved.includes(id);

  const handleResolve = (alertId: string) => {
    setResolved(prev => [...prev, alertId]);
  };

  const handleResolveAll = () => {
    const unresolvedVisible = visible
      .filter(a => !isResolved(a.id))
      .map(a => a.id);
    setResolved(prev => [...new Set([...prev, ...unresolvedVisible])]);
  };

  const visible = DEMO_ALERTS.filter(a => {
    const matchResolved = showResolved ? true : !isResolved(a.id);
    const matchSeverity = severityFilter === "all" || a.severity === severityFilter;
    const matchType     = typeFilter     === "all" || a.type     === typeFilter;
    return matchResolved && matchSeverity && matchType;
  });

  const unresolvedVisible = visible.filter(a => !isResolved(a.id));

  const activeCritical = DEMO_ALERTS.filter(a => a.severity === "critical" && !isResolved(a.id)).length;
  const activeHigh     = DEMO_ALERTS.filter(a => a.severity === "high"     && !isResolved(a.id)).length;
  const activeMedium   = DEMO_ALERTS.filter(a => a.severity === "medium"   && !isResolved(a.id)).length;
  const activeLow      = DEMO_ALERTS.filter(a => a.severity === "low"      && !isResolved(a.id)).length;

  return (
    <Fragment>
      <Pageheader currentpage="Alerts & Monitoring" activepage="Agent Network" mainpage="Alerts" />

      <div className="space-y-5">

        {/* ── Critical alert banner ── */}
        {activeCritical > 0 && (
          <div className="fk-alert-critical flex items-center gap-3">
            <i className="bx bx-error-circle text-red-500 text-2xl flex-shrink-0 animate-pulse"></i>
            <div className="flex-1">
              <p className="font-bold text-sm text-red-700">{activeCritical} Critical Alert{activeCritical > 1 ? "s" : ""} Require Immediate Attention</p>
              <p className="text-xs text-red-500 mt-0.5">These alerts may be impacting agent operations right now.</p>
            </div>
            <button
              onClick={() => setSeverityFilter("critical")}
              className="bg-gradient-to-r from-red-500 to-red-600 text-white text-xs px-4 py-2 rounded-[9px] font-bold hover:from-red-600 hover:to-red-700 shadow-[0_2px_8px_rgba(220,38,38,0.25)] transition flex-shrink-0"
            >
              View Critical
            </button>
          </div>
        )}

        {/* ── Severity summary cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {([
            { sev:"critical" as AlertSeverity, count:activeCritical, border:"border-red-200",    iconBg:"bg-red-100",    iconText:"text-red-600",    badgeCls:"fk-badge-critical" },
            { sev:"high"     as AlertSeverity, count:activeHigh,     border:"border-orange-200", iconBg:"bg-orange-100", iconText:"text-orange-600", badgeCls:"fk-badge-high"     },
            { sev:"medium"   as AlertSeverity, count:activeMedium,   border:"border-yellow-200", iconBg:"bg-yellow-100", iconText:"text-yellow-600", badgeCls:"fk-badge-medium"   },
            { sev:"low"      as AlertSeverity, count:activeLow,      border:"border-blue-200",   iconBg:"bg-blue-100",   iconText:"text-blue-600",   badgeCls:"fk-badge-low"      },
          ]).map(({ sev, count, border, iconBg, iconText, badgeCls }) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev === severityFilter ? "all" : sev)}
              className={`bg-white dark:bg-zinc-900 rounded-[14px] border p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] transition hover:shadow-[0_4px_12px_rgba(0,0,0,0.10)] ${border} ${
                severityFilter === sev ? "ring-2 ring-blue-400 ring-offset-1" : ""
              }`}
            >
              <div className={`${iconBg} rounded-xl p-2 w-fit mb-3`}>
                <i className={`${SEVERITY_CONFIG[sev].icon} text-xl ${iconText}`}></i>
              </div>
              <p className="text-[26px] font-bold text-[#111827] dark:text-white">{count}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`fk-badge ${badgeCls} capitalize`}>{sev}</span>
              </div>
              <p className="text-xs text-[#9CA3AF] mt-1">active alerts</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* ── Alert feed (left 2/3) ── */}
          <div className="xl:col-span-2 space-y-4">

            {/* Filters + Resolve All */}
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-[#9CA3AF] mr-1">Filter:</span>
                {(["all","low-float","no-transactions","kyc-expiry","suspicious-activity","failed-txn","threshold-breach"] as (AlertType | "all")[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-1 rounded-[8px] text-xs font-medium transition ${
                      typeFilter === t ? "fk-tab-active" : "fk-tab-inactive"
                    }`}
                  >
                    {t === "all" ? "All Types" : TYPE_LABELS[t as AlertType]}
                  </button>
                ))}
                <div className="ml-auto flex items-center gap-2">
                  {unresolvedVisible.length >= 2 && (
                    <button
                      onClick={handleResolveAll}
                      className="px-3 py-1 rounded-[8px] text-xs font-medium bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 shadow-[0_2px_8px_rgba(34,197,94,0.25)] transition flex items-center gap-1"
                    >
                      <i className="bx bx-check-double"></i>
                      Resolve All ({unresolvedVisible.length})
                    </button>
                  )}
                  <button
                    onClick={() => setShowResolved(!showResolved)}
                    className={`px-3 py-1 rounded-[8px] text-xs font-medium transition ${
                      showResolved ? "fk-tab-active" : "fk-tab-inactive"
                    }`}
                  >
                    {showResolved ? "Hide Resolved" : "Show Resolved"}
                  </button>
                </div>
              </div>
            </div>

            {/* Alert cards */}
            <div className="space-y-3">
              {visible.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
                  <div className="text-center py-16 text-gray-400">
                    <i className="bx bx-check-shield text-5xl block mb-3 text-green-400 opacity-80"></i>
                    <p className="text-sm font-semibold text-green-600">All clear — no active alerts</p>
                  </div>
                </div>
              ) : (
                visible.map(alert => {
                  const isCriticalUnresolved = alert.severity === "critical" && !isResolved(alert.id);
                  return (
                    <div
                      key={alert.id}
                      className={`bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 border-l-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] p-4 flex gap-4 items-start transition hover:shadow-[0_4px_12px_rgba(0,0,0,0.09)]
                        ${isResolved(alert.id)
                          ? "opacity-50 border-l-gray-300"
                          : SEVERITY_CONFIG[alert.severity].leftBorder
                        }
                        ${isCriticalUnresolved ? "ring-2 ring-red-200 animate-pulse" : ""}
                      `}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
                        ${alert.severity === "critical" ? "bg-red-100" : alert.severity === "high" ? "bg-orange-100" : alert.severity === "medium" ? "bg-yellow-100" : "bg-blue-100"}`}>
                        <i className={`${TYPE_ICON[alert.type]} text-lg
                          ${alert.severity === "critical" ? "text-red-600" : alert.severity === "high" ? "text-orange-600" : alert.severity === "medium" ? "text-yellow-600" : "text-blue-600"}`}></i>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`fk-badge capitalize ${
                            alert.severity === "critical" ? "fk-badge-critical" :
                            alert.severity === "high"     ? "fk-badge-high"     :
                            alert.severity === "medium"   ? "fk-badge-medium"   :
                            "fk-badge-low"
                          }`}>
                            {alert.severity}
                          </span>
                          <span className="text-xs text-gray-500 font-medium">{TYPE_LABELS[alert.type]}</span>
                          {alert.source === "system" && (
                            <span className="fk-badge fk-badge-purple">System</span>
                          )}
                          {isResolved(alert.id) && (
                            <span className="fk-badge fk-badge-success">Resolved</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 dark:text-zinc-300">{alert.message}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {alert.agent !== "—" ? `${alert.agentName} · ${alert.agent} · ` : ""}{alert.time}
                        </p>
                      </div>
                      {!isResolved(alert.id) && (
                        <button
                          onClick={() => handleResolve(alert.id)}
                          className="flex-shrink-0 bg-gradient-to-r from-green-500 to-green-600 text-white text-xs px-3 py-1.5 rounded-[8px] hover:from-green-600 hover:to-green-700 shadow-[0_2px_6px_rgba(34,197,94,0.25)] transition font-medium"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── Right panel (monitoring) ── */}
          <div className="space-y-5">

            {/* System health with uptime arcs */}
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                <p className="fk-section-title">System Health</p>
              </div>
              <div className="space-y-4">
                {SYSTEM_SERVICES.map(s => (
                  <div key={s.name} className="flex items-center gap-3">
                    <UptimeArc
                      pct={Math.round(s.uptime)}
                      color={s.status === "online" ? "#22c55e" : s.status === "degraded" ? "#eab308" : "#ef4444"}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 dark:text-zinc-300">{s.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          s.status === "online" ? "bg-green-500" : s.status === "degraded" ? "bg-yellow-400" : "bg-red-500"
                        }`}></span>
                        <span className={`text-xs font-medium capitalize ${
                          s.status === "online" ? "text-green-600" : s.status === "degraded" ? "text-yellow-600" : "text-red-600"
                        }`}>{s.status}</span>
                        <span className="text-xs text-gray-400">{s.latency}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Alert thresholds */}
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <p className="fk-section-title mb-4">Alert Thresholds</p>
              <div className="space-y-3">
                {[
                  { label:"Minimum Float Balance",  value:"RWF 5,000",     icon:"bx bx-wallet"         },
                  { label:"Float Low Warning",       value:"RWF 10,000",    icon:"bx bx-error-alt"      },
                  { label:"Inactivity Threshold",    value:"7 days",        icon:"bx bx-time"           },
                  { label:"Failed TXN Rate",         value:"30%/hour",      icon:"bx bx-x-circle"       },
                  { label:"Daily Volume Limit",      value:"RWF 5,000,000", icon:"bx bx-trending-up"    },
                  { label:"KYC Expiry Warning",      value:"30 days prior", icon:"bx bx-id-card"        },
                ].map(t => (
                  <div key={t.label} className="flex items-center justify-between py-0.5">
                    <div className="flex items-center gap-2">
                      <i className={`${t.icon} text-gray-400 text-base flex-shrink-0`}></i>
                      <span className="text-xs text-gray-600 dark:text-zinc-400">{t.label}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-800 dark:text-zinc-200 whitespace-nowrap ml-3">{t.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AlertsMonitoring;
