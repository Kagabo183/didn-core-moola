/**
 * AGENT NETWORK — ISSUE MANAGEMENT
 * Purpose: Track, triage, and resolve operational issues across the agent network.
 *
 * API hooks (wire when ready):
 *   GET  /api/v1/agent/issues
 *   PATCH /api/v1/agent/issues/{id}/status
 *   POST /api/v1/agent/issues/{id}/resolve
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import TablePagination from "../../components/common/table-pagination";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "../../container/admin/admin-date-range";

type IssueSeverity = "critical" | "high" | "medium" | "low";
type IssueStatus   = "detected" | "assigned" | "investigating" | "resolved";
type IssueType     = "no-transactions" | "low-float" | "kyc-expiry" | "suspicious-activity" | "failed-txn" | "compliance";

interface Issue {
  id:          string;
  agent:       string;
  agentName:   string;
  type:        IssueType;
  severity:    IssueSeverity;
  auto:        boolean;
  created:     string;
  date:        string;   // ISO date for range filtering
  slaHours:    number;
  elapsed:     number;
  status:      IssueStatus;
  assignedTo?: string;
  description: string;
}

const _today = new Date();
const _daysAgo = (n: number) => new Date(_today.getTime() - n * 86_400_000).toISOString();

const DEMO_ISSUES: Issue[] = [
  { id:"ISS-001", agent:"AGT-0031", agentName:"Claude Ntaganda",   type:"no-transactions",    severity:"critical", auto:true,  created:"Today 06:00",   date:_daysAgo(0),  slaHours:4,  elapsed:4,  status:"detected",      description:"No transactions recorded in last 48 hours. Float balance is zero."          },
  { id:"ISS-004", agent:"AGT-0005", agentName:"Eric Ndayishimiye", type:"suspicious-activity", severity:"critical", auto:false, created:"Today 08:30",   date:_daysAgo(0),  slaHours:2,  elapsed:2,  status:"investigating",  assignedTo:"Risk Team",  description:"Multiple failed large-amount transactions from same IP."                  },
  { id:"ISS-002", agent:"AGT-0087", agentName:"Amina Ndahayo",     type:"low-float",           severity:"high",     auto:true,  created:"Today 07:15",   date:_daysAgo(0),  slaHours:8,  elapsed:3,  status:"assigned",       assignedTo:"Ops Team A", description:"Float balance dropped below RWF 1,000 threshold."                        },
  { id:"ISS-003", agent:"AGT-0006", agentName:"Diane Mukamana",    type:"kyc-expiry",          severity:"high",     auto:true,  created:"Yesterday",     date:_daysAgo(1),  slaHours:24, elapsed:26, status:"assigned",       assignedTo:"KYC Team",   description:"National ID on file expired 3 days ago. Account at risk of suspension." },
  { id:"ISS-005", agent:"AGT-0041", agentName:"Jean Bosco",        type:"failed-txn",          severity:"medium",   auto:true,  created:"2 days ago",    date:_daysAgo(2),  slaHours:48, elapsed:12, status:"resolved",       assignedTo:"Ops Team B", description:"High ratio of failed transactions (3/5 failed in 1 hour)."              },
  { id:"ISS-006", agent:"AGT-0019", agentName:"Solange Ingabire",  type:"compliance",          severity:"low",      auto:false, created:"3 days ago",    date:_daysAgo(3),  slaHours:72, elapsed:18, status:"resolved",       assignedTo:"Compliance", description:"Missing monthly report submission."                                      },
];

const SEVERITY_CONFIG: Record<IssueSeverity, { gradient: string; badge: string; dot: string; border: string }> = {
  critical: { gradient:"from-red-500 to-rose-600",     badge:"bg-red-100 text-red-700",       dot:"bg-red-500",    border:"border-l-red-500"    },
  high:     { gradient:"from-orange-500 to-orange-600", badge:"bg-orange-100 text-orange-700",  dot:"bg-orange-500", border:"border-l-orange-500" },
  medium:   { gradient:"from-yellow-500 to-yellow-600", badge:"bg-yellow-100 text-yellow-700",  dot:"bg-yellow-500", border:"border-l-yellow-400" },
  low:      { gradient:"from-blue-500 to-blue-600",     badge:"bg-blue-100 text-blue-700",     dot:"bg-blue-400",   border:"border-l-blue-400"   },
};

const STATUS_STEP: Record<IssueStatus, number> = {
  detected: 0, assigned: 1, investigating: 2, resolved: 3,
};

const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  "no-transactions":    "No Transactions",
  "low-float":          "Low Float",
  "kyc-expiry":         "KYC Expiry",
  "suspicious-activity":"Suspicious Activity",
  "failed-txn":         "Failed Transactions",
  "compliance":         "Compliance",
};

const SEV_ORDER: IssueSeverity[] = ["critical", "high", "medium", "low"];

const ISSUE_PAGE_SIZE = 20;

const IssueManagement: FC = () => {
  const { selectedRange } = useAdminDateRange();
  const [search,       setSearch]       = useState("");
  const [selected,     setSelected]     = useState<Issue | null>(null);
  const [collapsed,    setCollapsed]    = useState<Set<IssueSeverity>>(new Set());
  const [statusFilter, setStatusFilter] = useState<IssueStatus | "all">("all");
  const [issuePage,    setIssuePage]    = useState(1);

  const rangeFiltered  = filterByAdminRange(DEMO_ISSUES, selectedRange, i => i.date);

  const filteredIssues = rangeFiltered.filter(i => {
    const matchStatus = statusFilter === "all" || i.status === statusFilter;
    const matchSearch = search === "" ||
      i.id.toLowerCase().includes(search.toLowerCase()) ||
      i.agentName.toLowerCase().includes(search.toLowerCase()) ||
      i.agent.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const isSLABreached = (i: Issue) => i.elapsed >= i.slaHours && i.status !== "resolved";

  const issueTotalPages = Math.max(1, Math.ceil(filteredIssues.length / ISSUE_PAGE_SIZE));
  const safePage        = Math.min(issuePage, issueTotalPages);
  const pagedIssues     = filteredIssues.slice((safePage - 1) * ISSUE_PAGE_SIZE, safePage * ISSUE_PAGE_SIZE);

  const toggleCollapse = (sev: IssueSeverity) => {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(sev)) next.delete(sev);
      else next.add(sev);
      return next;
    });
  };

  const handleAction = (issueId: string, action: string) => {
    alert(`Issue ${issueId} → ${action}\nWire: PATCH /api/v1/agent/issues/${issueId}/${action}`);
    setSelected(null);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Issue Management" activepage="Agent Network" mainpage="Issue Management" />

      <div className="space-y-5">

        {/* ── Date Range Filter ── */}
        <AdminDateRangeBar description="Filter issues by date range across the agent network." />

        {/* ── Severity KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {SEV_ORDER.map(sev => {
            const count = DEMO_ISSUES.filter(i => i.severity === sev && i.status !== "resolved").length;
            const SEV_CARD: Record<string, { bg: string; icon: string; iconBg: string; label: string; text: string }> = {
              critical: { bg: "bg-white dark:bg-zinc-900 border border-red-100",    icon: "bx bx-error-circle", iconBg: "bg-red-100 text-red-600",    label: "text-red-700",    text: "#DC2626" },
              high:     { bg: "bg-white dark:bg-zinc-900 border border-orange-100", icon: "bx bx-error",        iconBg: "bg-orange-100 text-orange-600", label: "text-orange-700", text: "#EA580C" },
              medium:   { bg: "bg-white dark:bg-zinc-900 border border-yellow-100", icon: "bx bx-info-circle",  iconBg: "bg-yellow-100 text-yellow-600", label: "text-yellow-700", text: "#D97706" },
              low:      { bg: "bg-white dark:bg-zinc-900 border border-blue-100",   icon: "bx bx-bell",         iconBg: "bg-blue-100 text-blue-600",    label: "text-blue-700",   text: "#2563EB" },
            };
            const c = SEV_CARD[sev];
            return (
              <div key={sev} className={`${c.bg} rounded-[14px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]`}>
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.iconBg}`}>
                    <i className={`${c.icon} text-xl`}></i>
                  </div>
                  <span className={`fk-badge fk-badge-${sev} capitalize`}>{sev}</span>
                </div>
                <p className="text-[28px] font-extrabold text-[#111827] dark:text-white leading-tight">{count}</p>
                <p className={`text-sm font-semibold mt-1 capitalize ${c.label}`}>{sev} Issues</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">open / unresolved</p>
              </div>
            );
          })}
        </div>

        {/* ── Status workflow ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <p className="fk-section-title mb-4">Issue Status Workflow</p>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(["detected","assigned","investigating","resolved"] as IssueStatus[]).map((s, idx, arr) => (
              <div key={s} className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => setStatusFilter(s === statusFilter ? "all" : s)}
                  className={`flex flex-col items-center gap-1.5 px-4 py-3 rounded-[10px] border transition min-w-[120px] ${
                    statusFilter === s
                      ? "border-blue-400 bg-blue-50 shadow-[0_0_0_3px_rgba(37,99,235,0.1)] dark:bg-blue-900/20"
                      : "border-[#E5E7EB] bg-[#FAFAFA] dark:bg-zinc-800 hover:border-blue-200 hover:bg-blue-50/50"
                  }`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold
                    ${s === "detected" ? "bg-red-500" : s === "assigned" ? "bg-orange-500" : s === "investigating" ? "bg-blue-500" : "bg-green-500"}`}>
                    {DEMO_ISSUES.filter(i => i.status === s).length}
                  </span>
                  <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300 capitalize">{s}</span>
                </button>
                {idx < arr.length - 1 && <span className="text-gray-300 text-xl flex-shrink-0">→</span>}
              </div>
            ))}
          </div>
        </div>

        {/* ── Issue detail drawer ── */}
        {selected && (
          <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex justify-end">
            <div className="bg-white dark:bg-zinc-900 w-full max-w-md shadow-2xl overflow-y-auto">
              <div className="p-5 border-b flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className={`w-3 h-3 rounded-full ${SEVERITY_CONFIG[selected.severity].dot}`}></span>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">{selected.id}</h3>
                  {selected.auto && (
                    <span className="fk-badge fk-badge-purple">Auto-detected</span>
                  )}
                </div>
                <button onClick={() => setSelected(null)} className="text-gray-400 text-2xl hover:text-gray-600">×</button>
              </div>

              <div className="p-5 space-y-5">
                {/* Timeline progress */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Resolution Timeline</p>
                  <div className="flex gap-1 mb-1">
                    {(["detected","assigned","investigating","resolved"] as IssueStatus[]).map((s, idx) => (
                      <div
                        key={s}
                        className={`flex-1 h-2 rounded-full transition-all ${
                          STATUS_STEP[selected.status] >= idx
                            ? selected.status === "resolved" ? "bg-green-500" : "bg-blue-500"
                            : "bg-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between">
                    {(["Detected","Assigned","Investigating","Resolved"] as string[]).map(s => (
                      <span key={s} className="text-xs text-gray-400">{s}</span>
                    ))}
                  </div>
                </div>

                {/* Detail grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { k: "Agent",    v: `${selected.agentName} (${selected.agent})` },
                    { k: "Type",     v: ISSUE_TYPE_LABELS[selected.type]             },
                    { k: "Severity", v: selected.severity                            },
                    { k: "Created",  v: selected.created                             },
                    { k: "SLA",      v: `${selected.slaHours}h`                     },
                    { k: "Assigned", v: selected.assignedTo ?? "Unassigned"          },
                  ].map(row => (
                    <div key={row.k} className="bg-gray-50 dark:bg-zinc-800 rounded-xl p-3">
                      <p className="text-xs text-gray-400">{row.k}</p>
                      <p className="text-sm font-semibold text-gray-700 dark:text-zinc-200 capitalize">{row.v}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-gray-50 dark:bg-zinc-800 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Description</p>
                  <p className="text-sm text-gray-700 dark:text-zinc-300">{selected.description}</p>
                </div>

                {isSLABreached(selected) && (
                  <div className="fk-alert-critical text-sm font-medium flex items-center gap-2 text-red-700">
                    <i className="bx bx-time text-base flex-shrink-0"></i>
                    SLA Breached — exceeded {selected.slaHours}h resolution target
                  </div>
                )}

                {selected.status !== "resolved" && (
                  <div className="flex gap-2 pt-1">
                    {selected.status === "detected" && (
                      <button
                        onClick={() => handleAction(selected.id, "assign")}
                        className="flex-1 fk-btn-primary py-2 text-sm"
                      >
                        Assign
                      </button>
                    )}
                    {selected.status === "assigned" && (
                      <button
                        onClick={() => handleAction(selected.id, "status")}
                        className="flex-1 fk-btn-primary py-2 text-sm"
                      >
                        Start Investigation
                      </button>
                    )}
                    <button
                      onClick={() => handleAction(selected.id, "escalate")}
                      className="flex-1 border border-orange-300 text-orange-600 rounded-[9px] py-2 text-sm font-medium hover:bg-orange-50 transition"
                    >
                      Escalate
                    </button>
                    <button
                      onClick={() => handleAction(selected.id, "resolve")}
                      className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-[9px] py-2 text-sm font-semibold hover:from-green-600 hover:to-green-700 transition shadow-[0_2px_8px_rgba(22,163,74,0.22)]"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Filter + table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <div className="flex flex-col sm:flex-row gap-3 justify-between p-5 border-b border-[#F5F5F5] dark:border-zinc-700">
            <div className="flex gap-1.5 flex-wrap">
              {(["all","detected","assigned","investigating","resolved"] as (IssueStatus | "all")[]).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition capitalize ${
                    statusFilter === s ? "fk-tab-active" : "fk-tab-inactive"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Search issue, agent…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="fk-input px-3 py-1.5 text-sm w-52"
            />
          </div>

          {/* Grouped by severity */}
          {SEV_ORDER.map(sev => {
            const group = pagedIssues.filter(i => i.severity === sev);
            if (group.length === 0) return null;
            const isOpen = !collapsed.has(sev);
            return (
              <div key={sev} className="border-b border-gray-100 dark:border-zinc-700 last:border-b-0">
                {/* Group header */}
                <button
                  className={`w-full flex items-center justify-between px-5 py-3 text-left hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition`}
                  onClick={() => toggleCollapse(sev)}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-2.5 h-2.5 rounded-full ${SEVERITY_CONFIG[sev].dot}`}></span>
                    <span className="text-sm font-semibold text-[#374151] dark:text-zinc-300 capitalize">{sev}</span>
                    <span className={`fk-badge fk-badge-${sev}`}>{group.length}</span>
                  </div>
                  <i className={`bx ${isOpen ? "bx-chevron-up" : "bx-chevron-down"} text-gray-400 text-lg`}></i>
                </button>

                {/* Group rows */}
                {isOpen && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr>
                          <th className={`px-4 py-3 text-left ${TABLE_NO_HEADER_CLASS}`}>No.</th>
                          {[
                            "Issue ID",
                            "Agent",
                            "Type",
                            "Source",
                            "Created",
                            "SLA",
                            "Status",
                            "Actions",
                          ].map((h) => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      {group.map((issue, idx) => (
                        <tbody key={issue.id}>
                          <tr
                            className={`hover:bg-blue-50 dark:hover:bg-zinc-800/50 cursor-pointer transition border-l-4 ${SEVERITY_CONFIG[sev].border} ${
                              isSLABreached(issue) ? "bg-red-50 dark:bg-red-900/10 hover:bg-red-100" :
                              idx % 2 === 1 ? "bg-gray-50 dark:bg-zinc-800/30" : ""
                            }`}
                            onClick={() => setSelected(issue)}
                          >
                            <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(pagedIssues.findIndex(i => i.id === issue.id), safePage, ISSUE_PAGE_SIZE)}</td>
                            <td className="px-4 py-3 text-xs font-mono text-gray-500 whitespace-nowrap w-20">{issue.id}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <p className="text-xs font-semibold text-gray-800 dark:text-zinc-200">{issue.agentName}</p>
                              <p className="text-xs text-gray-400">{issue.agent}</p>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{ISSUE_TYPE_LABELS[issue.type]}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {issue.auto
                                ? <span className="fk-badge fk-badge-purple">Auto</span>
                                : <span className="fk-badge fk-badge-neutral">Manual</span>}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#9CA3AF] whitespace-nowrap">{issue.created}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`text-xs font-semibold ${isSLABreached(issue) ? "text-red-600" : "text-[#6B7280]"}`}>
                                {issue.elapsed}h / {issue.slaHours}h {isSLABreached(issue) && "⚠"}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`fk-badge capitalize ${
                                issue.status === "detected"      ? "fk-badge-danger"   :
                                issue.status === "assigned"      ? "fk-badge-orange"   :
                                issue.status === "investigating" ? "fk-badge-info"     :
                                "fk-badge-success"
                              }`}>{issue.status}</span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => setSelected(issue)}
                                className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                              >
                                View →
                              </button>
                            </td>
                          </tr>
                        </tbody>
                      ))}
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          {filteredIssues.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <i className="bx bx-inbox text-5xl mb-3 block"></i>
              <p className="text-sm">No records found</p>
            </div>
          )}

          <div className="px-5 py-2 border-t border-gray-100 dark:border-zinc-700 text-xs text-gray-400">
            {filteredIssues.length} issues shown · GET /api/v1/agent/issues
          </div>
          <TablePagination
            page={safePage}
            totalPages={issueTotalPages}
            totalItems={filteredIssues.length}
            pageSize={ISSUE_PAGE_SIZE}
            onChange={setIssuePage}
            itemLabel="issues"
          />
        </div>
      </div>
    </Fragment>
  );
};

export default IssueManagement;
