/**
 * AGENT NETWORK — AGENT LIFECYCLE
 * Purpose: Full agent lifecycle management — onboarding through deactivation.
 *
 * API hooks (wire when ready):
 *   GET  /api/v1/agent
 *   POST /api/v1/agent
 *   PATCH /api/v1/agent/{agentId}/status
 */
import { FC, Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import TablePagination from "../../components/common/table-pagination";
import { AdminDateRangeBar } from "../../container/admin/admin-date-range";

type LifecycleTab = "all" | "onboarding" | "active" | "dormant" | "suspended" | "deactivated";
type AgentType    = "master" | "sub" | "corporate";

interface AgentRow {
  id:         string;
  name:       string;
  phone:      string;
  type:       AgentType;
  kycStatus:  "verified" | "pending" | "rejected" | "expired";
  status:     LifecycleTab;
  lastActive: string;
  subAgents:  number;
  float:      string;
  email:      string;
}

const DEMO_AGENTS: AgentRow[] = [
  { id:"AGT-0001", name:"Jean Bosco Niyonzima", phone:"+250 789 000 001", type:"master",    kycStatus:"verified", status:"active",     lastActive:"Today, 09:41",  subAgents:12, float:"RWF 84,500", email:"jbosco@example.com"   },
  { id:"AGT-0002", name:"Marie Claire Uwase",   phone:"+250 789 000 002", type:"sub",       kycStatus:"verified", status:"active",     lastActive:"Today, 08:17",  subAgents:0,  float:"RWF 22,000", email:"mclaire@example.com"  },
  { id:"AGT-0003", name:"Patrick Habimana",     phone:"+250 789 000 003", type:"master",    kycStatus:"pending",  status:"onboarding", lastActive:"—",             subAgents:0,  float:"—",          email:"phabimana@example.com"},
  { id:"AGT-0004", name:"Solange Ingabire",     phone:"+250 789 000 004", type:"sub",       kycStatus:"verified", status:"dormant",    lastActive:"12 days ago",   subAgents:0,  float:"RWF 3,100",  email:"singabire@example.com"},
  { id:"AGT-0005", name:"Eric Ndayishimiye",    phone:"+250 789 000 005", type:"corporate", kycStatus:"verified", status:"suspended",  lastActive:"3 days ago",    subAgents:5,  float:"RWF 0",      email:"endayi@example.com"   },
  { id:"AGT-0006", name:"Diane Mukamana",       phone:"+250 789 000 006", type:"sub",       kycStatus:"expired",  status:"onboarding", lastActive:"—",             subAgents:0,  float:"—",          email:"dmukamana@example.com"},
];

const KYC_BADGE: Record<string, string> = {
  verified: "bg-green-100 text-green-700",
  pending:  "bg-yellow-100 text-yellow-700",
  rejected: "bg-red-100 text-red-700",
  expired:  "bg-orange-100 text-orange-700",
};

const STATUS_BADGE: Record<string, string> = {
  onboarding:  "bg-blue-100 text-blue-700",
  active:      "bg-green-100 text-green-700",
  dormant:     "bg-yellow-100 text-yellow-700",
  suspended:   "bg-orange-100 text-orange-700",
  deactivated: "bg-red-100 text-red-700",
};

const TYPE_BADGE: Record<AgentType, string> = {
  master:    "bg-purple-100 text-purple-700",
  sub:       "bg-slate-100 text-slate-600",
  corporate: "bg-indigo-100 text-indigo-700",
};

const STAGE_COUNTS = {
  onboarding:  DEMO_AGENTS.filter(a => a.status === "onboarding").length,
  active:      DEMO_AGENTS.filter(a => a.status === "active").length,
  dormant:     DEMO_AGENTS.filter(a => a.status === "dormant").length,
  suspended:   DEMO_AGENTS.filter(a => a.status === "suspended").length,
  deactivated: DEMO_AGENTS.filter(a => a.status === "deactivated").length,
};

const AgentLifecycle: FC = () => {
  const navigate = useNavigate();
  const { updateAgentStatus, addAgent, state } = useDemoStore();
  const [tab, setTab]           = useState<LifecycleTab>("all");
  const [search, setSearch]     = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentRow | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", type: "sub", email: "" });
  const [toast, setToast] = useState<string | null>(null);
  const [page, setPage]   = useState(1);
  const PAGE_SIZE          = 20;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const tabs: { key: LifecycleTab; label: string }[] = [
    { key: "all",         label: "All"         },
    { key: "onboarding",  label: "Onboarding"  },
    { key: "active",      label: "Active"      },
    { key: "dormant",     label: "Dormant"     },
    { key: "suspended",   label: "Suspended"   },
    { key: "deactivated", label: "Deactivated" },
  ];

  const visible = DEMO_AGENTS.filter((a) => {
    const matchTab    = tab === "all" || a.status === tab;
    const matchSearch = search === "" ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.id.toLowerCase().includes(search.toLowerCase()) ||
      a.phone.includes(search);
    return matchTab && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleStatusChange = (agentId: string, newStatus: string) => {
    updateAgentStatus(agentId, newStatus as any);
    showToast(`Agent ${agentId} status updated to ${newStatus}`);
    setSelectedAgent(null);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    addAgent({
      name:        form.name,
      phone:       form.phone,
      sectorId:    state.sectors[0]?.id ?? "SEC-01",
      territoryId: state.territories[0]?.id ?? "TER-01",
    });
    showToast(`Agent "${form.name}" added to the system.`);
    setShowCreate(false);
    setForm({ name: "", phone: "", type: "sub", email: "" });
  };

  return (
    <Fragment>
      <Pageheader currentpage="Agent Lifecycle" activepage="Agent Network" mainpage="Agent Lifecycle" />

      {/* Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-[999] bg-green-600 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-xl flex items-center gap-2">
          <i className="bx bx-check-circle text-lg" /> {toast}
        </div>
      )}

      <div className="space-y-5">

        {/* ── Date Range Filter ── */}
        <AdminDateRangeBar description="Filter and view coordinator / agent lifecycle data using the shared date range." />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {([
            { key: "onboarding",  label: "Onboarding",  iconBg: "bg-blue-100 text-blue-600",   icon: "bx bx-user-plus",    trend: "+2", up: true  },
            { key: "active",      label: "Active",      iconBg: "bg-green-100 text-green-600",  icon: "bx bx-check-circle", trend: "0%", up: true  },
            { key: "dormant",     label: "Dormant",     iconBg: "bg-yellow-100 text-yellow-600",icon: "bx bx-moon",         trend: "+1", up: false },
            { key: "suspended",   label: "Suspended",   iconBg: "bg-orange-100 text-orange-600",icon: "bx bx-pause-circle", trend: "0",  up: true  },
            { key: "deactivated", label: "Deactivated", iconBg: "bg-red-100 text-red-600",      icon: "bx bx-x-circle",     trend: "0",  up: true  },
          ] as { key: keyof typeof STAGE_COUNTS; label: string; iconBg: string; icon: string; trend: string; up: boolean }[]).map((s) => (
            <button
              key={s.key}
              onClick={() => setTab(tab === s.key ? "all" : s.key)}
              className={`bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border p-5 text-left transition hover:shadow-md ${
                tab === s.key ? "border-blue-400 ring-2 ring-blue-100" : "border-gray-100 dark:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${s.iconBg}`}>
                  <i className={`${s.icon} text-lg`}></i>
                </div>
                <span className={`text-xs font-semibold ${s.up ? "text-green-600" : "text-red-500"}`}>
                  {s.up ? "▲" : "▼"} {s.trend}
                </span>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{STAGE_COUNTS[s.key]}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </button>
          ))}
        </div>

        {/* ── Create agent modal ── */}
        {showCreate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
              <div className="p-6 border-b flex justify-between items-center">
                <h3 className="font-bold text-lg text-gray-900">Register New Agent</h3>
                <button onClick={() => setShowCreate(false)} className="text-gray-400 text-2xl leading-none hover:text-gray-600">×</button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Agent full name"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="+250 7XX XXX XXX"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email (optional)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="agent@example.com"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Agent Type</label>
                  <select
                    value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value })}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="sub">Sub-Agent</option>
                    <option value="master">Master Agent</option>
                    <option value="corporate">Corporate Agent</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="flex-1 border border-gray-200 text-gray-700 rounded-xl px-4 py-2 text-sm hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90 transition"
                  >
                    Register Agent
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Agent detail drawer ── */}
        {selectedAgent && (
          <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex justify-end">
            <div
              className="bg-white dark:bg-zinc-900 w-full max-w-sm shadow-2xl overflow-y-auto"
              style={{ animation: "slideIn 0.2s ease-out" }}
            >
              <div className="p-5 border-b flex justify-between items-center">
                <h3 className="font-bold text-base text-gray-900 dark:text-white">Agent Detail</h3>
                <button
                  onClick={() => setSelectedAgent(null)}
                  className="text-gray-400 text-2xl leading-none hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              <div className="p-5 space-y-5">
                {/* Avatar + info */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg flex-shrink-0">
                    {selectedAgent.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-white">{selectedAgent.name}</p>
                    <p className="text-xs text-gray-500">{selectedAgent.id} · {selectedAgent.phone}</p>
                    <p className="text-xs text-gray-400">{selectedAgent.email}</p>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${TYPE_BADGE[selectedAgent.type]}`}>{selectedAgent.type}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[selectedAgent.status] || "bg-gray-100"}`}>{selectedAgent.status}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${KYC_BADGE[selectedAgent.kycStatus]}`}>KYC: {selectedAgent.kycStatus}</span>
                </div>

                {/* Detail grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { k: "Float Balance", v: selectedAgent.float       },
                    { k: "Sub-Agents",    v: String(selectedAgent.subAgents) },
                    { k: "Last Active",   v: selectedAgent.lastActive   },
                    { k: "Agent ID",      v: selectedAgent.id           },
                  ].map(row => (
                    <div key={row.k} className="bg-gray-50 dark:bg-zinc-800 rounded-xl p-3">
                      <p className="text-xs text-gray-400">{row.k}</p>
                      <p className="text-sm font-semibold text-gray-700 dark:text-zinc-200">{row.v}</p>
                    </div>
                  ))}
                </div>

                {/* Lifecycle actions */}
                <div className="border-t pt-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Lifecycle Actions</p>
                  {selectedAgent.status !== "active" && (
                    <button
                      onClick={() => handleStatusChange(selectedAgent.id, "active")}
                      className="w-full bg-green-600 text-white rounded-xl py-2 text-sm font-medium hover:opacity-90 transition"
                    >
                      Approve / Activate
                    </button>
                  )}
                  {selectedAgent.status === "active" && (
                    <button
                      onClick={() => handleStatusChange(selectedAgent.id, "dormant")}
                      className="w-full bg-yellow-500 text-white rounded-xl py-2 text-sm font-medium hover:opacity-90 transition"
                    >
                      Mark Dormant
                    </button>
                  )}
                  {(selectedAgent.status === "dormant" || selectedAgent.status === "suspended") && (
                    <button
                      onClick={() => handleStatusChange(selectedAgent.id, "active")}
                      className="w-full bg-blue-600 text-white rounded-xl py-2 text-sm font-medium hover:opacity-90 transition"
                    >
                      Reactivate
                    </button>
                  )}
                  {selectedAgent.status !== "suspended" && selectedAgent.status !== "deactivated" && (
                    <button
                      onClick={() => handleStatusChange(selectedAgent.id, "suspended")}
                      className="w-full bg-orange-500 text-white rounded-xl py-2 text-sm font-medium hover:opacity-90 transition"
                    >
                      Suspend Agent
                    </button>
                  )}
                  {selectedAgent.status !== "deactivated" && (
                    <button
                      onClick={() => handleStatusChange(selectedAgent.id, "deactivated")}
                      className="w-full bg-red-600 text-white rounded-xl py-2 text-sm font-medium hover:opacity-90 transition"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Agent registry table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-gray-100 dark:border-zinc-700">
            {/* Tabs */}
            <div className="flex gap-1 flex-wrap">
              {tabs.map(t => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    tab === t.key
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {t.label}
                  {t.key !== "all" && (
                    <span className="ml-1 opacity-70">
                      {DEMO_AGENTS.filter(a => a.status === t.key).length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search by name, ID, phone…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm w-52 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <button
                onClick={() => setShowCreate(true)}
                className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90 transition flex items-center gap-1 whitespace-nowrap"
              >
                <i className="bx bx-plus"></i> Quick Register
              </button>
              <button
                onClick={() => navigate(`${import.meta.env.BASE_URL}network/recruitment`)}
                className="bg-green-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:opacity-90 transition flex items-center gap-1 whitespace-nowrap"
              >
                <i className="bx bx-user-plus"></i> Full Application
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50 dark:bg-zinc-800 sticky top-0 z-10">
                <tr>
                  <th className={`px-4 py-3 ${TABLE_NO_HEADER_CLASS}`}>No.</th>
                  {["Agent ID", "Name", "Phone", "Type", "KYC", "Status", "Last Active", "Float", "Sub-Agents", "Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={10}>
                      <div className="text-center py-16 text-gray-400">
                        <i className="bx bx-inbox text-5xl mb-3 block"></i>
                        <p className="text-sm">No records found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paged.map((agent, idx) => (
                    <tr
                      key={agent.id}
                      className={`hover:bg-blue-50 dark:hover:bg-zinc-800/50 cursor-pointer transition ${
                        idx % 2 === 1 ? "bg-gray-50 dark:bg-zinc-800/30" : ""
                      }`}
                      onClick={() => setSelectedAgent(agent)}
                    >
                      <td className={`${TABLE_NO_CELL_CLASS} px-4`}>{getRowNumber(idx, safePage, PAGE_SIZE)}</td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-500 whitespace-nowrap">{agent.id}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-800 dark:text-zinc-200 whitespace-nowrap">{agent.name}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{agent.phone}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${TYPE_BADGE[agent.type]}`}>{agent.type}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${KYC_BADGE[agent.kycStatus]}`}>{agent.kycStatus}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[agent.status] || "bg-gray-100 text-gray-600"}`}>{agent.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{agent.lastActive}</td>
                      <td className="px-4 py-3 text-xs font-medium text-gray-700 whitespace-nowrap">{agent.float}</td>
                      <td className="px-4 py-3 text-xs text-center text-gray-600">{agent.subAgents}</td>
                      <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedAgent(agent)}
                          className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                        >
                          Manage →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-2 border-t border-gray-100 dark:border-zinc-700 flex justify-between text-xs text-gray-400">
            <span>Showing {visible.length} of {DEMO_AGENTS.length} agents</span>
            <span>GET /api/v1/agent</span>
          </div>
          <TablePagination
            page={safePage}
            totalPages={totalPages}
            totalItems={visible.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            itemLabel="agents"
          />
        </div>
      </div>
    </Fragment>
  );
};

export default AgentLifecycle;
