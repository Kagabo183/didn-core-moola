/**
 * ADMIN — AUDIT LOG
 *
 * Immutable log of all system actions. Read-only.
 */
import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

interface AuditEntry {
  id:        string;
  timestamp: string;
  actor:     string;
  actorId:   string;
  action:    string;
  target:    string;
  targetId:  string;
  category:  string;
  ip:        string;
}

const AUDIT_LOG: AuditEntry[] = [
  { id:"AUD-001", timestamp:"2026-04-22 10:38", actor:"Admin",      actorId:"USR-001", action:"KYC Submitted",    target:"Eva Kanyange",         targetId:"USR-005", category:"kyc",   ip:"196.44.51.12" },
  { id:"AUD-002", timestamp:"2026-04-22 10:14", actor:"Admin",      actorId:"USR-001", action:"Loan Approved",    target:"Loan AGT-0015",         targetId:"LN-002",  category:"loan",  ip:"196.44.51.12" },
  { id:"AUD-003", timestamp:"2026-04-22 09:58", actor:"Admin",      actorId:"USR-001", action:"Agent Suspended",  target:"Frank Gasana",          targetId:"USR-006", category:"user",  ip:"196.44.51.12" },
  { id:"AUD-004", timestamp:"2026-04-22 09:40", actor:"Mike Master",actorId:"USR-002", action:"Float Distributed",target:"Carol Uwera",            targetId:"USR-003", category:"float", ip:"196.44.100.77" },
  { id:"AUD-005", timestamp:"2026-04-22 09:12", actor:"Admin",      actorId:"USR-001", action:"KYC Rejected",     target:"Josephine Uwineza",     targetId:"USR-011", category:"kyc",   ip:"196.44.51.12" },
  { id:"AUD-006", timestamp:"2026-04-21 17:30", actor:"Admin",      actorId:"USR-001", action:"Role Changed",     target:"Henry Bizimana",        targetId:"USR-008", category:"user",  ip:"196.44.51.12" },
  { id:"AUD-007", timestamp:"2026-04-21 16:00", actor:"System",     actorId:"SYS",     action:"User Registered",  target:"New Agent #AGT-1012",   targetId:"USR-012", category:"user",  ip:"196.44.200.1"  },
  { id:"AUD-008", timestamp:"2026-04-21 14:50", actor:"Admin",      actorId:"USR-001", action:"KYC Approved",     target:"James Hakizimana",      targetId:"USR-010", category:"kyc",   ip:"196.44.51.12" },
  { id:"AUD-009", timestamp:"2026-04-21 13:00", actor:"Mike Master",actorId:"USR-002", action:"Sub-Agent Created",target:"David Nshimiyimana",    targetId:"USR-004", category:"user",  ip:"196.44.100.77" },
  { id:"AUD-010", timestamp:"2026-04-20 11:00", actor:"System",     actorId:"SYS",     action:"Fraud Alert",      target:"AGT-0033",              targetId:"FRD-001", category:"fraud", ip:"196.44.200.1"  },
];

const CATEGORY_BADGE: Record<string, string> = {
  kyc:   "bg-yellow-100 text-yellow-700",
  loan:  "bg-green-100 text-green-700",
  user:  "bg-blue-100 text-blue-700",
  float: "bg-purple-100 text-purple-700",
  fraud: "bg-red-100 text-red-700",
};

const AdminAudit: FC = () => {
  const [catFilter,    setCatFilter]    = useState("all");
  const [actorFilter,  setActorFilter]  = useState("");
  const [search,       setSearch]       = useState("");

  const visible = useMemo(() =>
    AUDIT_LOG.filter(e =>
      (catFilter === "all" || e.category === catFilter) &&
      (!actorFilter || e.actor === actorFilter) &&
      (!search || e.action.toLowerCase().includes(search.toLowerCase()) || e.target.toLowerCase().includes(search.toLowerCase())),
    ), [catFilter, actorFilter, search]);

  const actors = [...new Set(AUDIT_LOG.map(e => e.actor))];

  return (
    <Fragment>
      <Pageheader currentpage="Audit Log" activepage="Risk & Compliance" mainpage="Audit Log" />

      <div className="p-4 md:p-6 space-y-5">

        {/* Banner */}
        <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl px-4 py-3">
          <i className="bx bx-lock-open-alt text-blue-500 text-lg flex-shrink-0"></i>
          <p className="text-sm text-blue-700 dark:text-blue-300">Audit log is read-only. All entries are tamper-evident and timestamped.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
              placeholder="Search action or target…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select value={catFilter}   onChange={e => setCatFilter(e.target.value)}   className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none">
            <option value="all">All categories</option>
            <option value="kyc">KYC</option>
            <option value="user">User</option>
            <option value="float">Float</option>
            <option value="loan">Loan</option>
            <option value="fraud">Fraud</option>
          </select>
          <select value={actorFilter} onChange={e => setActorFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none">
            <option value="">All actors</option>
            {actors.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["ID","Timestamp","Actor","Action","Target","Category","IP"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {visible.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-12 text-gray-400 text-sm">No entries match the current filters</td></tr>
                ) : visible.map((e, index) => (
                  <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{e.id}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 dark:text-zinc-400 whitespace-nowrap">{e.timestamp}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white whitespace-nowrap">
                      {e.actor}
                      <span className="text-xs text-gray-400 dark:text-zinc-500 ml-1">({e.actorId})</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-zinc-300 whitespace-nowrap">{e.action}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400 whitespace-nowrap">
                      {e.target}
                      <span className="text-xs text-gray-400 dark:text-zinc-500 ml-1">({e.targetId})</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${CATEGORY_BADGE[e.category] ?? "bg-gray-100 text-gray-600"}`}>{e.category}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{e.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AdminAudit;
