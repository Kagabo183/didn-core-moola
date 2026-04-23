/**
 * ADMIN — FRAUD ALERTS
 *
 * Shows flagged suspicious transactions and agents.
 * Admin can investigate, dismiss, or escalate.
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

interface Alert {
  id:          string;
  severity:    "high" | "medium" | "low";
  agentId:     string;
  agentName:   string;
  description: string;
  amount:      number;
  detectedAt:  string;
  status:      "open" | "investigating" | "dismissed" | "escalated";
}

const fmtRWF = (n: number) => `RWF ${n.toLocaleString()}`;

const INITIAL_ALERTS: Alert[] = [
  { id:"FRD-001", severity:"high",   agentId:"AGT-0033", agentName:"Eric Ndayishimiye",    description:"Unusual cash-out pattern — 12 transactions in 4 minutes totalling RWF 240k",      amount:240000, detectedAt:"2026-04-22 09:55", status:"open"          },
  { id:"FRD-002", severity:"high",   agentId:"AGT-0044", agentName:"Solange Ingabire",     description:"Float balance below RWF 0 after reported transaction — possible manipulation",     amount:15000,  detectedAt:"2026-04-22 08:31", status:"investigating" },
  { id:"FRD-003", severity:"medium", agentId:"AGT-0015", agentName:"Patrick Habimana",     description:"Customer PIN used from different device/location within 2 minutes",                amount:50000,  detectedAt:"2026-04-21 22:10", status:"open"          },
  { id:"FRD-004", severity:"medium", agentId:"AGT-0022", agentName:"Marie Claire Uwimana", description:"Multiple failed PIN attempts followed by successful transaction",                   amount:30000,  detectedAt:"2026-04-21 18:45", status:"dismissed"     },
  { id:"FRD-005", severity:"low",    agentId:"AGT-0011", agentName:"Jean Bosco Niyonzima", description:"Sudden spike in transaction volume — 3× daily average within 1 hour",              amount:80000,  detectedAt:"2026-04-20 14:20", status:"dismissed"     },
];

const SEVERITY_BADGE: Record<string, string> = {
  high:   "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
  medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400",
  low:    "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400",
};

const STATUS_BADGE: Record<string, string> = {
  open:          "bg-red-100 text-red-700",
  investigating: "bg-yellow-100 text-yellow-700",
  dismissed:     "bg-gray-100 text-gray-500",
  escalated:     "bg-purple-100 text-purple-700",
};

const AdminFraud: FC = () => {
  const [alerts,  setAlerts]  = useState<Alert[]>(INITIAL_ALERTS);
  const [filter,  setFilter]  = useState<"all" | Alert["status"]>("all");

  const update = (id: string, status: Alert["status"]) =>
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, status } : a));

  const open = alerts.filter(a => a.status === "open").length;
  const visible = alerts.filter(a => filter === "all" || a.status === filter);

  return (
    <Fragment>
      <Pageheader currentpage="Fraud Alerts" activepage="Risk & Compliance" mainpage="Fraud Alerts" />

      <div className="p-4 md:p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">Fraud Monitoring</h2>
            {open > 0 && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-0.5">
                {open} open alert{open > 1 ? "s" : ""} requiring attention
              </p>
            )}
          </div>
          <div className="flex gap-1 bg-gray-100 dark:bg-zinc-800 rounded-xl p-1">
            {(["open","investigating","dismissed","escalated","all"] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                  filter === f ? "bg-white dark:bg-zinc-700 text-blue-600 shadow-sm" : "text-gray-500 dark:text-zinc-400"
                }`}
              >{f}</button>
            ))}
          </div>
        </div>

        {/* Summary row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Open",          value: alerts.filter(a => a.status === "open").length,          color:"text-red-600",   bg:"bg-red-50 dark:bg-red-500/10",     ic:"bx bx-error-circle" },
            { label:"Investigating", value: alerts.filter(a => a.status === "investigating").length,  color:"text-yellow-600",bg:"bg-yellow-50 dark:bg-yellow-500/10",ic:"bx bx-search-alt"  },
            { label:"Dismissed",     value: alerts.filter(a => a.status === "dismissed").length,      color:"text-gray-500",  bg:"bg-gray-50 dark:bg-zinc-800",      ic:"bx bx-check-circle" },
            { label:"Escalated",     value: alerts.filter(a => a.status === "escalated").length,      color:"text-purple-600",bg:"bg-purple-50 dark:bg-purple-500/10",ic:"bx bx-up-arrow-circle" },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <i className={`${k.ic} text-2xl ${k.color}`}></i>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Alert cards */}
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400">
              <i className="bx bx-shield-check text-5xl mb-3 text-green-400"></i>
              <p className="text-sm">No alerts in this category</p>
            </div>
          ) : visible.map(a => (
            <div key={a.id} className={`bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border-l-4 border-gray-100 dark:border-zinc-700 p-5 ${a.severity === "high" ? "border-l-red-500" : a.severity === "medium" ? "border-l-yellow-500" : "border-l-blue-400"}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${SEVERITY_BADGE[a.severity]}`}>{a.severity}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                    <span className="text-xs text-gray-400 dark:text-zinc-500">{a.detectedAt}</span>
                  </div>
                  <p className="text-sm text-gray-800 dark:text-white font-medium mb-1">{a.description}</p>
                  <p className="text-xs text-gray-400 dark:text-zinc-500">
                    Agent: <span className="text-gray-700 dark:text-zinc-300 font-medium">{a.agentName}</span> ({a.agentId}) ·
                    Amount involved: <span className="font-semibold">{fmtRWF(a.amount)}</span>
                  </p>
                </div>
                {(a.status === "open" || a.status === "investigating") && (
                  <div className="flex gap-2 flex-shrink-0">
                    {a.status === "open" && (
                      <button onClick={() => update(a.id, "investigating")} className="px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-xs font-semibold rounded-lg transition">Investigate</button>
                    )}
                    <button onClick={() => update(a.id, "escalated")}  className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-semibold rounded-lg transition dark:bg-purple-500/20 dark:text-purple-400">Escalate</button>
                    <button onClick={() => update(a.id, "dismissed")}  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-semibold rounded-lg transition">Dismiss</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Fragment>
  );
};

export default AdminFraud;
