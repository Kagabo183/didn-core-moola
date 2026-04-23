import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

const STATUS_BADGE: Record<string, string> = {
  active:    "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  inactive:  "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-zinc-300",
  suspended: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
};

const AdminUsers: FC = () => {
  const { state, updateAgentStatus } = useDemoStore();
  const { agents, sectors, territories } = state;

  const [search,     setSearch]     = useState("");
  const [statusFlt,  setStatusFlt]  = useState("all");
  const [territoryFlt, setTerritoryFlt] = useState("all");
  const [confirmId,  setConfirmId]  = useState<string|null>(null);
  const [confirmAction, setConfirmAction] = useState<"suspended"|"active"|null>(null);

  const visible = useMemo(() =>
    agents.filter(a =>
      (statusFlt === "all" || a.status === statusFlt) &&
      (territoryFlt === "all" || a.territoryId === territoryFlt) &&
      (!search || a.name.toLowerCase().includes(search.toLowerCase()) ||
       a.id.toLowerCase().includes(search.toLowerCase()) ||
       a.phone.includes(search))
    )
  , [agents, search, statusFlt, territoryFlt]);

  const active    = agents.filter(a=>a.status==="active").length;
  const suspended = agents.filter(a=>a.status==="suspended").length;
  const inactive  = agents.filter(a=>a.status==="inactive").length;

  const handleAction = (agentId: string, action: "suspended"|"active") => {
    setConfirmId(agentId);
    setConfirmAction(action);
  };

  const confirm = () => {
    if (confirmId && confirmAction) {
      updateAgentStatus(confirmId, confirmAction);
      setConfirmId(null);
      setConfirmAction(null);
    }
  };

  return (
    <Fragment>
      <Pageheader currentpage="User Management" activepage="System" mainpage="Users" />

      {/* Confirm modal */}
      {confirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${confirmAction==="suspended"?"bg-red-100 dark:bg-red-500/20":"bg-green-100 dark:bg-green-500/20"}`}>
              <i className={`${confirmAction==="suspended"?"bx bx-block text-red-600":"bx bx-check-circle text-green-600"} text-2xl`}></i>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-base mb-1">
              {confirmAction==="suspended" ? "Suspend Agent" : "Activate Agent"}
            </h3>
            <p className="text-sm text-gray-500 dark:text-white/60 mb-5">
              {confirmAction==="suspended"
                ? "This will block the agent from all operations. You can reactivate later."
                : "This will restore full access for the agent."}
            </p>
            <div className="flex gap-3">
              <button onClick={()=>{setConfirmId(null);setConfirmAction(null);}} className="flex-1 px-4 py-2 border border-gray-200 dark:border-defaultborder/10 rounded-xl text-sm font-semibold text-gray-600 dark:text-white hover:bg-gray-50 dark:hover:bg-bodybg transition">Cancel</button>
              <button onClick={confirm} className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${confirmAction==="suspended"?"bg-red-600 hover:bg-red-700":"bg-green-600 hover:bg-green-700"}`}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Total Agents",  value: agents.length,  ic:"bx bx-group",        bg:"bg-blue-50 dark:bg-blue-500/10",     c:"text-blue-600"   },
            { label:"Active",        value: active,          ic:"bx bx-check-circle", bg:"bg-green-50 dark:bg-green-500/10",   c:"text-green-600"  },
            { label:"Inactive",      value: inactive,        ic:"bx bx-time-five",    bg:"bg-gray-50 dark:bg-zinc-800",        c:"text-gray-500"   },
            { label:"Suspended",     value: suspended,       ic:"bx bx-block",        bg:"bg-red-50 dark:bg-red-500/10",       c:"text-red-600"    },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center ${k.c}`}>
                <i className={`${k.ic} text-lg`}></i>
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Agent status bars by territory */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Agent Distribution by Territory</h3>
          <div className="space-y-3">
            {territories.map(ter => {
              const terAgents = agents.filter(a=>a.territoryId===ter.id);
              const terActive = terAgents.filter(a=>a.status==="active").length;
              const pct = terAgents.length ? Math.round(terActive/terAgents.length*100) : 0;
              const floatTotal = terAgents.reduce((s,a)=>s+a.floatBalance,0);
              return (
                <div key={ter.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-700 dark:text-white/80 font-medium">{ter.name}</span>
                    <span className="text-gray-400">{terActive}/{terAgents.length} active · {fmtRWF(floatTotal)}</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-2">
                    <div className="bg-indigo-500 h-2 rounded-full" style={{width:`${pct}%`}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none"
              placeholder="Search by name, ID or phone…"
              value={search}
              onChange={e=>setSearch(e.target.value)}
            />
          </div>
          <select value={territoryFlt} onChange={e=>setTerritoryFlt(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
            <option value="all">All territories</option>
            {territories.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={statusFlt} onChange={e=>setStatusFlt(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 dark:border-defaultborder/10 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-800 dark:text-white">Agents <span className="text-gray-400 font-normal">({visible.length})</span></p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Agent","Phone","Sector","Territory","Float Balance","Volume","Txns","Joined","Status","Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {visible.length === 0 ? (
                  <tr><td colSpan={11} className="text-center py-12 text-gray-400 text-sm">No agents match filters</td></tr>
                ) : visible.map((a, index) => {
                  const sec = sectors.find(s=>s.id===a.sectorId);
                  const ter = territories.find(t=>t.id===a.territoryId);
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-bodybg transition">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,1,visible.length||1)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white whitespace-nowrap">{a.name}</p>
                        <p className="text-xs text-gray-400 font-mono">{a.id}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-white/70 whitespace-nowrap">{a.phone}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-white/70">{sec?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-white/50 text-xs">{ter?.name ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold text-sm ${a.floatBalance < 20000 ? "text-red-600" : "text-gray-800 dark:text-white"}`}>{fmtRWF(a.floatBalance)}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-white/70">{fmtRWF(a.totalVolume)}</td>
                      <td className="px-4 py-3 text-gray-500 dark:text-white/50 text-xs">{a.txCount}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{a.joinDate}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {a.status !== "suspended" ? (
                            <button
                              onClick={()=>handleAction(a.id,"suspended")}
                              className="px-2.5 py-1 bg-red-50 dark:bg-red-500/10 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-100 transition"
                            >Suspend</button>
                          ) : (
                            <button
                              onClick={()=>handleAction(a.id,"active")}
                              className="px-2.5 py-1 bg-green-50 dark:bg-green-500/10 text-green-600 text-xs font-semibold rounded-lg hover:bg-green-100 transition"
                            >Activate</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AdminUsers;
