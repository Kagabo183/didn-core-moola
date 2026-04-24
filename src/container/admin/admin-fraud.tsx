import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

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

const INITIAL_ALERTS: Alert[] = [
  { id:"FRD-001", severity:"high",   agentId:"AGT-006", agentName:"Chantal Mukeshimana",   description:"Unusual cash-out pattern — 12 transactions in 4 minutes totalling RWF 240k",   amount:240000, detectedAt:"2026-04-22 09:55", status:"open"          },
  { id:"FRD-002", severity:"high",   agentId:"AGT-018", agentName:"Claudette Mukamuganga",  description:"Float balance below RWF 0 after reported transaction — possible manipulation",  amount:15000,  detectedAt:"2026-04-22 08:31", status:"investigating" },
  { id:"FRD-003", severity:"medium", agentId:"AGT-003", agentName:"Eric Ndayishimiye",      description:"Customer PIN used from different device within 2 minutes",                       amount:50000,  detectedAt:"2026-04-21 22:10", status:"open"          },
  { id:"FRD-004", severity:"medium", agentId:"AGT-005", agentName:"Alexis Tuyishime",       description:"Multiple failed PIN attempts followed by successful transaction",                 amount:30000,  detectedAt:"2026-04-21 18:45", status:"dismissed"     },
  { id:"FRD-005", severity:"low",    agentId:"AGT-001", agentName:"Jean Bosco Niyonzima",   description:"Sudden spike in transaction volume — 3× daily average within 1 hour",           amount:80000,  detectedAt:"2026-04-20 14:20", status:"dismissed"     },
  { id:"FRD-006", severity:"high",   agentId:"AGT-009", agentName:"Gerard Ntirenganya",     description:"Float purchased twice in 30 min — possible account sharing",                    amount:100000, detectedAt:"2026-04-20 11:05", status:"open"          },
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

const PAGE_SIZE = 5;

const AdminFraud: FC = () => {
  const { updateAgentStatus, state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const { agents } = state;

  const [alerts,  setAlerts]  = useState<Alert[]>(INITIAL_ALERTS);
  const [filter,  setFilter]  = useState<"all" | Alert["status"]>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [suspendConfirm, setSuspendConfirm] = useState<string|null>(null);

  const update = (id: string, status: Alert["status"]) =>
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, status } : a));

  const scopedAlerts = useMemo(
    () => filterByAdminRange(alerts, selectedRange, (alert) => alert.detectedAt),
    [alerts, selectedRange],
  );
  const visible = scopedAlerts.filter(a =>
    (filter === "all" || a.status === filter) &&
    (!search || a.id.toLowerCase().includes(search.toLowerCase()) || a.agentName.toLowerCase().includes(search.toLowerCase()) || a.description.toLowerCase().includes(search.toLowerCase())),
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const paged = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSuspend = (agentId: string) => {
    updateAgentStatus(agentId, "suspended");
    setSuspendConfirm(null);
    setAlerts(prev => prev.map(a => a.agentId === agentId && a.status === "open" ? { ...a, status: "escalated" } : a));
  };

  /* analytics */
  const highCount   = scopedAlerts.filter(a=>a.severity==="high").length;
  const openCount   = scopedAlerts.filter(a=>a.status==="open").length;
  const totalAmount = scopedAlerts.reduce((s,a)=>s+a.amount,0);
  const suspendedFromAlerts = useMemo(() =>
    scopedAlerts.filter(a=>a.status==="escalated").map(a=>agents.find(ag=>ag.id===a.agentId)).filter(Boolean)
  ,[scopedAlerts,agents]);

  return (
    <Fragment>
      <Pageheader currentpage="Fraud Alerts" activepage="Risk & Compliance" mainpage="Fraud Alerts" />

      {/* Suspend confirm */}
      {suspendConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-500/20 flex items-center justify-center mb-4">
              <i className="bx bx-block text-red-600 text-2xl"></i>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-base mb-1">Suspend Agent</h3>
            <p className="text-sm text-gray-500 dark:text-white/60 mb-5">
              This will immediately block <strong>{alerts.find(a=>a.id===suspendConfirm)?.agentName}</strong> from all operations and mark the alert as escalated.
            </p>
            <div className="flex gap-3">
              <button onClick={()=>setSuspendConfirm(null)} className="flex-1 px-4 py-2 border border-gray-200 dark:border-defaultborder/10 rounded-xl text-sm font-semibold text-gray-600 dark:text-white hover:bg-gray-50 dark:hover:bg-bodybg">Cancel</button>
              <button onClick={()=>handleSuspend(alerts.find(a=>a.id===suspendConfirm)!.agentId)} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">Suspend Now</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <AdminDateRangeBar description="Keep fraud monitoring aligned with the same shared admin date window." />

        {/* Analytics strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Open",           value: openCount,              ic:"bx bx-error-circle",    bg:"bg-red-50 dark:bg-red-500/10",     c:"text-red-600"    },
            { label:"High Severity",  value: highCount,              ic:"bx bx-alarm",           bg:"bg-orange-50 dark:bg-orange-500/10",c:"text-orange-600" },
            { label:"Investigating",  value: alerts.filter(a=>a.status==="investigating").length, ic:"bx bx-search-alt", bg:"bg-yellow-50 dark:bg-yellow-500/10",c:"text-yellow-600" },
            { label:"Amount at Risk", value: fmtRWF(totalAmount),    ic:"bx bx-wallet-alt",      bg:"bg-purple-50 dark:bg-purple-500/10",c:"text-purple-600" },
          ].map(k=>(
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <i className={`${k.ic} text-2xl ${k.c}`}></i>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Severity breakdown */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Alert Severity Overview</h3>
          <div className="space-y-3">
            {(["high","medium","low"] as const).map(sev=>{
              const count = scopedAlerts.filter(a=>a.severity===sev).length;
              const pct   = scopedAlerts.length ? Math.round(count/scopedAlerts.length*100) : 0;
              const barC  = sev==="high"?"bg-red-500":sev==="medium"?"bg-yellow-400":"bg-blue-400";
              return (
                <div key={sev}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="capitalize font-medium text-gray-700 dark:text-white/80">{sev} severity</span>
                    <span className="text-gray-400">{count} alerts ({pct}%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-2">
                    <div className={`${barC} h-2 rounded-full`} style={{width:`${pct}%`}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-1 bg-gray-100 dark:bg-bodybg rounded-xl p-1">
            {(["open","investigating","dismissed","escalated","all"] as const).map(f=>(
              <button key={f} onClick={()=>setFilter(f)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${filter===f?"bg-white dark:bg-bodybg2 text-indigo-600 shadow-sm":"text-gray-500 dark:text-white/50"}`}>
                {f}
              </button>
            ))}
          </div>
          {openCount > 0 && (
            <p className="text-sm text-red-600 dark:text-red-400 font-medium">
              {openCount} open alert{openCount>1?"s":""} requiring attention
            </p>
          )}
        </div>

        <div className="relative">
          <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search alert ID, agent, or description..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white"
          />
        </div>

        {/* Alert cards */}
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400">
              <i className="bx bx-shield-check text-5xl mb-3 text-green-400"></i>
              <p className="text-sm">No alerts in this category</p>
            </div>
          ) : paged.map(a => {
            const agentData = agents.find(ag=>ag.id===a.agentId);
            const isSuspended = agentData?.status === "suspended";
            return (
              <div key={a.id} className={`bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5 border-l-4 ${a.severity==="high"?"border-l-red-500":a.severity==="medium"?"border-l-yellow-500":"border-l-blue-400"}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${SEVERITY_BADGE[a.severity]}`}>{a.severity}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                      <span className="text-xs text-gray-400 dark:text-white/40">{a.detectedAt}</span>
                      {isSuspended && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Agent Suspended</span>}
                    </div>
                    <p className="text-sm text-gray-800 dark:text-white font-medium mb-1">{a.description}</p>
                    <p className="text-xs text-gray-400 dark:text-white/40">
                      Agent: <span className="text-gray-700 dark:text-white/70 font-medium">{a.agentName}</span> ({a.agentId}) ·
                      Amount: <span className="font-semibold">{fmtRWF(a.amount)}</span>
                      {agentData && <> · Float: <span className="font-semibold">{fmtRWF(agentData.floatBalance)}</span></>}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0 flex-wrap">
                    {a.status === "open" && (
                      <button onClick={()=>update(a.id,"investigating")} className="px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-xs font-semibold rounded-lg transition">Investigate</button>
                    )}
                    {(a.status === "open" || a.status === "investigating") && (
                      <>
                        <button onClick={()=>update(a.id,"escalated")} className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-semibold rounded-lg transition dark:bg-purple-500/20 dark:text-purple-400">Escalate</button>
                        <button onClick={()=>update(a.id,"dismissed")} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-semibold rounded-lg transition">Dismiss</button>
                        {!isSuspended && (
                          <button onClick={()=>setSuspendConfirm(a.id)} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition">Suspend Agent</button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          totalItems={visible.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
          itemLabel="fraud alerts"
        />

        {/* Suspended agents from fraud */}
        {suspendedFromAlerts.length > 0 && (
          <div className="bg-red-50 dark:bg-red-500/10 rounded-2xl border border-red-100 dark:border-red-500/20 p-5">
            <h3 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-3">Agents Suspended via Fraud</h3>
            <div className="space-y-2">
              {suspendedFromAlerts.map(ag => ag && (
                <div key={ag.id} className="flex items-center justify-between bg-white dark:bg-bodybg2 rounded-xl px-4 py-2.5 border border-red-100 dark:border-red-500/20">
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-white">{ag.name}</p>
                    <p className="text-xs text-gray-400">{ag.id} · {ag.phone}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Suspended</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default AdminFraud;
