import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

const STATUS_BADGE: Record<string, string> = {
  active:    "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  inactive:  "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-zinc-300",
  suspended: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
};

const ROLE_LABEL: Record<string, string> = {
  super_admin:           "Super Admin",
  agent_network_manager: "Network Manager",
  finance:               "Finance",
  territory_coordinator: "Territory Coordinator",
  sector_champion:       "Sector Champion",
  agent:                 "Agent",
};

const ROLE_BADGE: Record<string, string> = {
  super_admin:           "bg-purple-100 text-purple-700",
  agent_network_manager: "bg-indigo-100 text-indigo-700",
  finance:               "bg-teal-100 text-teal-700",
  territory_coordinator: "bg-blue-100 text-blue-700",
  sector_champion:       "bg-orange-100 text-orange-700",
  agent:                 "bg-gray-100 text-gray-700",
};

const AGENTS_PAGE_SIZE = 10;
const SYSTEM_PAGE_SIZE = 10;

interface SystemUser {
  id: string; name: string; username: string;
  role: string; territoryId?: string; sectorId?: string; agentId?: string;
}

const loadSystemUsers = (): SystemUser[] => {
  try {
    const raw = localStorage.getItem("ddin_users");
    if (!raw) return [];
    return (JSON.parse(raw) as any[]).map(u => ({
      id: u.id, name: u.name, username: u.username,
      role: u.role, territoryId: u.territoryId,
      sectorId: u.sectorId, agentId: u.agentId,
    }));
  } catch { return []; }
};

const AdminUsers: FC = () => {
  const { state, updateAgentStatus } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const { agents, sectors, territories } = state;

  const [activeTab,    setActiveTab]    = useState<"agents"|"system">("agents");
  const [search,       setSearch]       = useState("");
  const [statusFlt,    setStatusFlt]    = useState("all");
  const [territoryFlt, setTerritoryFlt] = useState("all");
  const [sectorFlt,    setSectorFlt]    = useState("all");
  const [roleFlt,      setRoleFlt]      = useState("all");
  const [agentsPage,   setAgentsPage]   = useState(1);
  const [systemPage,   setSystemPage]   = useState(1);
  const [confirmId,    setConfirmId]    = useState<string|null>(null);
  const [confirmAction,setConfirmAction]= useState<"suspended"|"active"|null>(null);

  const systemUsers = useMemo(() => loadSystemUsers(), []);
  const rangeTransactions = useMemo(
    () => filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date),
    [selectedRange, state.transactions],
  );
  const scopedAgents = useMemo(() => {
    const agentIds = new Set(rangeTransactions.map((transaction) => transaction.agentId));
    return agents.filter((agent) => agentIds.has(agent.id));
  }, [agents, rangeTransactions]);
  const filteredSystem = useMemo(() =>
    systemUsers.filter(u =>
      (roleFlt === "all" || u.role === roleFlt) &&
      (!search || u.name.toLowerCase().includes(search.toLowerCase()) ||
       u.username.toLowerCase().includes(search.toLowerCase()))
    )
  , [systemUsers, roleFlt, search]);

  const visible = useMemo(() =>
    scopedAgents.filter(a =>
      (statusFlt    === "all" || a.status      === statusFlt) &&
      (territoryFlt === "all" || a.territoryId === territoryFlt) &&
      (sectorFlt    === "all" || a.sectorId    === sectorFlt) &&
      (!search || a.name.toLowerCase().includes(search.toLowerCase()) ||
       a.id.toLowerCase().includes(search.toLowerCase()) ||
       a.phone.includes(search))
    )
  , [scopedAgents, search, statusFlt, territoryFlt, sectorFlt]);

  const active    = scopedAgents.filter(a=>a.status==="active").length;
  const suspended = scopedAgents.filter(a=>a.status==="suspended").length;
  const inactive  = scopedAgents.filter(a=>a.status==="inactive").length;
  const agentsTotalPages = Math.max(1, Math.ceil(visible.length / AGENTS_PAGE_SIZE));
  const pagedAgents = visible.slice((agentsPage - 1) * AGENTS_PAGE_SIZE, agentsPage * AGENTS_PAGE_SIZE);
  const systemTotalPages = Math.max(1, Math.ceil(filteredSystem.length / SYSTEM_PAGE_SIZE));
  const pagedSystemUsers = filteredSystem.slice((systemPage - 1) * SYSTEM_PAGE_SIZE, systemPage * SYSTEM_PAGE_SIZE);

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
        <AdminDateRangeBar description="Keep the admin date range in sync while reviewing user activity and status." />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Total Agents",  value: scopedAgents.length,  ic:"bx bx-group",        bg:"bg-blue-50 dark:bg-blue-500/10",     c:"text-blue-600"   },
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
              const terAgents = scopedAgents.filter(a=>a.territoryId===ter.id);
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

        {/* Tab Switcher */}
        <div className="flex gap-1 bg-gray-100 dark:bg-bodybg rounded-xl p-1 w-fit">
          {([
            { key: "agents", label: `Agents (${scopedAgents.length})`, icon: "bx bx-group" },
            { key: "system", label: `System Users (${systemUsers.length})`, icon: "bx bx-user-circle" },
          ] as const).map(tab => (
            <button key={tab.key} onClick={() => { setActiveTab(tab.key); setSearch(""); setRoleFlt("all"); setAgentsPage(1); setSystemPage(1); }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === tab.key ? "bg-white dark:bg-bodybg2 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-white/50 hover:text-gray-700"}`}>
              <i className={tab.icon}></i>{tab.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        {activeTab === "agents" ? (
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[160px]">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none"
                placeholder="Search by name, ID or phone…" value={search} onChange={e=>{setSearch(e.target.value);setAgentsPage(1);}} />
            </div>
            <select value={territoryFlt} onChange={e=>{setTerritoryFlt(e.target.value);setAgentsPage(1);}} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
              <option value="all">All territories</option>
              {territories.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select value={sectorFlt} onChange={e=>{setSectorFlt(e.target.value);setAgentsPage(1);}} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
              <option value="all">All sectors</option>
              {sectors.filter(s => territoryFlt === "all" || s.territoryId === territoryFlt).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={statusFlt} onChange={e=>{setStatusFlt(e.target.value);setAgentsPage(1);}} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[160px]">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none"
                placeholder="Search by name or username…" value={search} onChange={e=>{setSearch(e.target.value);setSystemPage(1);}} />
            </div>
            <select value={roleFlt} onChange={e=>{setRoleFlt(e.target.value);setSystemPage(1);}} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none">
              <option value="all">All Roles</option>
              {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        )}

        {/* AGENTS TABLE */}
        {activeTab === "agents" && (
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
                ) : pagedAgents.map((a, index) => {
                  const sec = sectors.find(s=>s.id===a.sectorId);
                  const ter = territories.find(t=>t.id===a.territoryId);
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-bodybg transition">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,agentsPage,AGENTS_PAGE_SIZE)}</td>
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
          <TablePagination
            page={agentsPage}
            totalPages={agentsTotalPages}
            totalItems={visible.length}
            pageSize={AGENTS_PAGE_SIZE}
            onChange={setAgentsPage}
            itemLabel="agents"
          />
        </div>
        )}

        {/* SYSTEM USERS TABLE */}
        {activeTab === "system" && (
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-defaultborder/10">
              <p className="text-sm font-semibold text-gray-800 dark:text-white">System Users <span className="text-gray-400 font-normal">({filteredSystem.length})</span></p>
              <p className="text-xs text-gray-400 mt-0.5">Staff accounts with platform access — managed via system configuration</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                  <tr>
                    <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                    {["Name","Username","Role","Scope","Status"].map(h=>(
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                  {filteredSystem.length === 0 ? (
                    <tr><td colSpan={6} className="py-12 text-center text-gray-400 text-sm">No system users found</td></tr>
                  ) : pagedSystemUsers.map((u, i) => {
                    const ter = u.territoryId ? territories.find(t=>t.id===u.territoryId) : null;
                    const sec = u.sectorId    ? sectors.find(s=>s.id===u.sectorId)         : null;
                    const scope = ter?.name ?? sec?.name ?? (u.agentId ? `Agent ${u.agentId}` : "System-wide");
                    return (
                      <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-bodybg transition">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, systemPage, SYSTEM_PAGE_SIZE)}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 dark:text-white">{u.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{u.id}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-white/70 font-mono text-xs">{u.username}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ROLE_BADGE[u.role] ?? "bg-gray-100 text-gray-600"}`}>
                            {ROLE_LABEL[u.role] ?? u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{scope}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Active</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={systemPage}
              totalPages={systemTotalPages}
              totalItems={filteredSystem.length}
              pageSize={SYSTEM_PAGE_SIZE}
              onChange={setSystemPage}
              itemLabel="system users"
            />
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default AdminUsers;
