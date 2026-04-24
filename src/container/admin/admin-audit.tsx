import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import * as XLSX from "xlsx";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

interface AuditEntry {
  id:        string;
  timestamp: string;
  actor:     string;
  actorId:   string;
  action:    string;
  target:    string;
  targetId:  string;
  category:  "kyc" | "loan" | "user" | "float" | "fraud" | "auth" | "system";
  ip:        string;
  severity:  "info" | "warn" | "critical";
}

const AUDIT_LOG: AuditEntry[] = [
  { id:"AUD-001", timestamp:"2026-04-23 10:52", actor:"Admin",          actorId:"USR-001", action:"Agent Suspended",     target:"Chantal Mukeshimana",   targetId:"AGT-006",  category:"user",   ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-002", timestamp:"2026-04-23 10:38", actor:"System",         actorId:"SYS",     action:"Fraud Alert Triggered",target:"AGT-006",              targetId:"FRD-001",  category:"fraud",  ip:"196.44.200.1",   severity:"critical" },
  { id:"AUD-003", timestamp:"2026-04-22 10:38", actor:"Admin",          actorId:"USR-001", action:"KYC Submitted",       target:"Eva Kanyange",          targetId:"USR-005",  category:"kyc",    ip:"196.44.51.12",   severity:"info"     },
  { id:"AUD-004", timestamp:"2026-04-22 10:14", actor:"Admin",          actorId:"USR-001", action:"Loan Approved",       target:"Celestin Mugisha",      targetId:"LN-002",   category:"loan",   ip:"196.44.51.12",   severity:"info"     },
  { id:"AUD-005", timestamp:"2026-04-22 09:58", actor:"Admin",          actorId:"USR-001", action:"Agent Suspended",     target:"Claudette Mukamuganga", targetId:"AGT-018",  category:"user",   ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-006", timestamp:"2026-04-22 09:40", actor:"TC Olivier",     actorId:"TC-001",  action:"Float Distributed",   target:"Jean Bosco Niyonzima",  targetId:"AGT-001",  category:"float",  ip:"196.44.100.77",  severity:"info"     },
  { id:"AUD-007", timestamp:"2026-04-22 09:12", actor:"Admin",          actorId:"USR-001", action:"KYC Rejected",        target:"Josephine Uwineza",     targetId:"USR-011",  category:"kyc",    ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-008", timestamp:"2026-04-21 17:30", actor:"Admin",          actorId:"USR-001", action:"Role Changed",        target:"Henry Bizimana",        targetId:"USR-008",  category:"user",   ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-009", timestamp:"2026-04-21 16:00", actor:"System",         actorId:"SYS",     action:"User Registered",     target:"New Agent AGT-028",     targetId:"AGT-028",  category:"user",   ip:"196.44.200.1",   severity:"info"     },
  { id:"AUD-010", timestamp:"2026-04-21 14:50", actor:"Admin",          actorId:"USR-001", action:"KYC Approved",        target:"James Hakizimana",      targetId:"USR-010",  category:"kyc",    ip:"196.44.51.12",   severity:"info"     },
  { id:"AUD-011", timestamp:"2026-04-21 13:00", actor:"TC Vestine",     actorId:"TC-002",  action:"Sub-Agent Created",   target:"New Agent TER-02",      targetId:"AGT-029",  category:"user",   ip:"196.44.100.88",  severity:"info"     },
  { id:"AUD-012", timestamp:"2026-04-20 11:00", actor:"System",         actorId:"SYS",     action:"Fraud Alert",         target:"AGT-003",               targetId:"FRD-003",  category:"fraud",  ip:"196.44.200.1",   severity:"critical" },
  { id:"AUD-013", timestamp:"2026-04-20 09:30", actor:"Finance",        actorId:"FIN-001", action:"Trust Account Top-up", target:"MoMo Network Float",   targetId:"TRUST-01", category:"float",  ip:"196.44.77.55",   severity:"info"     },
  { id:"AUD-014", timestamp:"2026-04-19 15:00", actor:"Admin",          actorId:"USR-001", action:"Loan Rejected",       target:"Jean Bosco Niyonzima",  targetId:"LN-004",   category:"loan",   ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-015", timestamp:"2026-04-19 10:00", actor:"System",         actorId:"SYS",     action:"Login Failed ×3",     target:"USR-007",               targetId:"USR-007",  category:"auth",   ip:"41.186.20.100",  severity:"critical" },
  { id:"AUD-016", timestamp:"2026-04-18 16:00", actor:"SC Claver",      actorId:"SC-001",  action:"Float Distributed",   target:"Marie Claire Uwimana",  targetId:"AGT-002",  category:"float",  ip:"196.44.101.02",  severity:"info"     },
  { id:"AUD-017", timestamp:"2026-04-18 12:30", actor:"Admin",          actorId:"USR-001", action:"System Config Changed",target:"Fraud Threshold",      targetId:"SYS-CFG",  category:"system", ip:"196.44.51.12",   severity:"warn"     },
  { id:"AUD-018", timestamp:"2026-04-17 09:00", actor:"Finance",        actorId:"FIN-001", action:"Reconciliation Run",  target:"Week 16 Float Txns",    targetId:"REC-W16",  category:"float",  ip:"196.44.77.55",   severity:"info"     },
  { id:"AUD-019", timestamp:"2026-04-16 14:00", actor:"System",         actorId:"SYS",     action:"Session Expired",     target:"TC Olivier",            targetId:"TC-001",   category:"auth",   ip:"196.44.200.1",   severity:"info"     },
  { id:"AUD-020", timestamp:"2026-04-15 11:00", actor:"Admin",          actorId:"USR-001", action:"Agent Activated",     target:"Angeline Mukamugenzi",  targetId:"AGT-012",  category:"user",   ip:"196.44.51.12",   severity:"info"     },
];

const CATEGORY_BADGE: Record<string, string> = {
  kyc:    "bg-yellow-100 text-yellow-700",
  loan:   "bg-green-100 text-green-700",
  user:   "bg-blue-100 text-blue-700",
  float:  "bg-purple-100 text-purple-700",
  fraud:  "bg-red-100 text-red-700",
  auth:   "bg-orange-100 text-orange-700",
  system: "bg-gray-100 text-gray-600",
};

const SEVERITY_DOT: Record<string, string> = {
  info:     "bg-blue-400",
  warn:     "bg-yellow-400",
  critical: "bg-red-500",
};

const PAGE_SIZE = 12;

const AdminAudit: FC = () => {
  const { selectedRange } = useAdminDateRange();
  const [catFilter,   setCatFilter]   = useState("all");
  const [sevFilter,   setSevFilter]   = useState("all");
  const [actorFilter, setActorFilter] = useState("");
  const [search,      setSearch]      = useState("");
  const [page,        setPage]        = useState(1);

  const scopedAuditLog = useMemo(
    () => filterByAdminRange(AUDIT_LOG, selectedRange, (entry) => entry.timestamp),
    [selectedRange],
  );
  const visible = useMemo(() =>
    scopedAuditLog.filter(e =>
      (catFilter   === "all" || e.category  === catFilter) &&
      (sevFilter   === "all" || e.severity  === sevFilter) &&
      (!actorFilter || e.actor === actorFilter) &&
      (!search || e.action.toLowerCase().includes(search.toLowerCase()) ||
       e.target.toLowerCase().includes(search.toLowerCase()) ||
       e.id.toLowerCase().includes(search.toLowerCase())),
    )
  , [scopedAuditLog, catFilter, sevFilter, actorFilter, search]);
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const paged = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const actors = [...new Set(scopedAuditLog.map(e => e.actor))];

  const criticals = scopedAuditLog.filter(e=>e.severity==="critical").length;
  const warns     = scopedAuditLog.filter(e=>e.severity==="warn").length;
  const byCategory = useMemo(()=>{
    const m: Record<string,number> = {};
    scopedAuditLog.forEach(e=>{ m[e.category]=(m[e.category]||0)+1; });
    return Object.entries(m).sort((a,b)=>b[1]-a[1]);
  },[scopedAuditLog]);

  const exportExcel = () => {
    const rows = visible.map(e=>({
      "ID":e.id,"Timestamp":e.timestamp,"Actor":e.actor,"ActorID":e.actorId,
      "Action":e.action,"Target":e.target,"TargetID":e.targetId,
      "Category":e.category,"Severity":e.severity,"IP":e.ip,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),"Audit Log");
    XLSX.writeFile(wb,"audit-log.xlsx");
  };

  return (
    <Fragment>
      <Pageheader currentpage="Audit Log" activepage="Risk & Compliance" mainpage="Audit Log" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Review audit activity in the same shared range used across admin pages." />

        {/* Summary strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Total Events",   value:scopedAuditLog.length, ic:"bx bx-file-find",  bg:"bg-blue-50 dark:bg-blue-500/10",     c:"text-blue-600"   },
            { label:"Critical",       value:criticals,         ic:"bx bx-error-circle",bg:"bg-red-50 dark:bg-red-500/10",      c:"text-red-600"    },
            { label:"Warnings",       value:warns,             ic:"bx bx-alarm",      bg:"bg-yellow-50 dark:bg-yellow-500/10",c:"text-yellow-600" },
            { label:"Unique Actors",  value:[...new Set(scopedAuditLog.map(e=>e.actor))].length, ic:"bx bx-user", bg:"bg-purple-50 dark:bg-purple-500/10",c:"text-purple-600" },
          ].map(k=>(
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

        {/* By category */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Events by Category</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {byCategory.map(([cat,count])=>(
              <button key={cat} onClick={()=>setCatFilter(catFilter===cat?"all":cat)}
                className={`flex flex-col items-center p-3 rounded-xl border transition ${catFilter===cat?"border-indigo-400 bg-indigo-50 dark:bg-indigo-500/20":"border-gray-100 dark:border-defaultborder/10 bg-white dark:bg-bodybg hover:bg-gray-50"}`}>
                <span className={`text-lg font-bold text-gray-800 dark:text-white`}>{count}</span>
                <span className={`text-xs font-medium mt-0.5 px-2 py-0.5 rounded-full capitalize ${CATEGORY_BADGE[cat]}`}>{cat}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Read-only notice */}
        <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl px-4 py-3">
          <i className="bx bx-lock-alt text-blue-500 text-lg flex-shrink-0"></i>
          <p className="text-sm text-blue-700 dark:text-blue-300">Audit log is read-only. All entries are tamper-evident and timestamped to the second.</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-indigo-500/30 outline-none"
              placeholder="Search action, target, or ID…"
              value={search}
              onChange={e=>{setSearch(e.target.value);setPage(1);}}
            />
          </div>
          <select value={catFilter}   onChange={e=>{setCatFilter(e.target.value);setPage(1);}}   className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white outline-none">
            <option value="all">All categories</option>
            {["kyc","user","float","loan","fraud","auth","system"].map(c=><option key={c} value={c}>{c}</option>)}
          </select>
          <select value={sevFilter}   onChange={e=>{setSevFilter(e.target.value);setPage(1);}}   className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white outline-none">
            <option value="all">All severities</option>
            <option value="info">Info</option>
            <option value="warn">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <select value={actorFilter} onChange={e=>{setActorFilter(e.target.value);setPage(1);}} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-700 dark:text-white outline-none">
            <option value="">All actors</option>
            {actors.map(a=><option key={a} value={a}>{a}</option>)}
          </select>
          <button onClick={exportExcel} className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-xl hover:bg-green-700 flex items-center gap-1.5">
            <i className="bx bx-spreadsheet" /> Export
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["ID","Timestamp","Sev.","Actor","Action","Target","Category","IP"].map(h=>(
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {visible.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-gray-400 text-sm">No entries match the current filters</td></tr>
                ) : paged.map((e,index) => (
                  <tr key={e.id} className={`hover:bg-gray-50 dark:hover:bg-bodybg transition ${e.severity==="critical"?"bg-red-50/30 dark:bg-red-500/5":""}`}>
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,page,PAGE_SIZE)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{e.id}</td>
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{e.timestamp}</td>
                    <td className="px-4 py-3">
                      <div className={`w-2 h-2 rounded-full ${SEVERITY_DOT[e.severity]}`} title={e.severity} />
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white whitespace-nowrap">
                      {e.actor}
                      <span className="text-xs text-gray-400 ml-1">({e.actorId})</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-white/70 whitespace-nowrap">{e.action}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-white/60 max-w-[180px]">
                      <p className="truncate">{e.target}</p>
                      <p className="text-xs text-gray-400">{e.targetId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${CATEGORY_BADGE[e.category]??"bg-gray-100 text-gray-600"}`}>{e.category}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{e.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={page}
            totalPages={totalPages}
            totalItems={visible.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            itemLabel="audit events"
          />
          <div className="px-5 py-3 border-t border-gray-50 dark:border-defaultborder/5 text-xs text-gray-400">
            Showing {visible.length} of {AUDIT_LOG.length} events
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AdminAudit;
