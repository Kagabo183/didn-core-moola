/**
 * SUB-AGENTS
 *
 * Shows all sub-agents under this agent / master-agent.
 * Real API: GET /api/v1/agent/sub-agents
 *
 * Capabilities per role:
 *   agent       → view own sub-agents, initiate float distribution (link to /agent/float)
 *   master_agent → view all agents in the network
 */
import { FC, Fragment, useEffect, useState, useCallback, useMemo } from "react";
import TablePagination from "../../components/common/table-pagination";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

// ─── Types ────────────────────────────────────────────────────────────────────
interface SubAgent {
  id:          string;
  name:        string;
  phone:       string;
  status:      "active" | "inactive" | "suspended";
  floatBalance:number;
  totalCashIn: number;
  totalCashOut:number;
  lastActivity:string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtRWF  = (n: number) => `RWF ${n.toLocaleString()}`;

const STATUS_BADGE: Record<string, string> = {
  active:    "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  inactive:  "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-zinc-400",
  suspended: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
};

const BALANCE_COLOR = (b: number) =>
  b < 5000  ? "text-red-600 dark:text-red-400" :
  b < 20000 ? "text-yellow-600 dark:text-yellow-400" :
              "text-green-600 dark:text-green-400";

// ─── Demo fallback ────────────────────────────────────────────────────────────
const DEMO: SubAgent[] = [
  { id:"AGT-1001", name:"Jean Bosco Niyonzima",  phone:"+250 788 100 101", status:"active",    floatBalance:45000,  totalCashIn:380000, totalCashOut:220000, lastActivity:"2026-04-22 09:41" },
  { id:"AGT-1002", name:"Marie Claire Uwimana",  phone:"+250 788 100 102", status:"active",    floatBalance:12500,  totalCashIn:192000, totalCashOut:155000, lastActivity:"2026-04-22 08:15" },
  { id:"AGT-1003", name:"Eric Ndayishimiye",     phone:"+250 788 100 103", status:"active",    floatBalance:3800,   totalCashIn:88000,  totalCashOut:72000,  lastActivity:"2026-04-22 07:55" },
  { id:"AGT-1004", name:"Solange Ingabire",      phone:"+250 788 100 104", status:"inactive",  floatBalance:500,    totalCashIn:40000,  totalCashOut:38000,  lastActivity:"2026-04-19 16:30" },
  { id:"AGT-1005", name:"Patrick Habimana",      phone:"+250 788 100 105", status:"active",    floatBalance:28000,  totalCashIn:310000, totalCashOut:195000, lastActivity:"2026-04-22 10:02" },
  { id:"AGT-1006", name:"Claudine Mukamana",     phone:"+250 788 100 106", status:"suspended", floatBalance:0,      totalCashIn:25000,  totalCashOut:24800,  lastActivity:"2026-04-15 11:00" },
];

// ─── Component ────────────────────────────────────────────────────────────────
const SubAgents: FC = () => {
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);
  const [agents,    setAgents]   = useState<SubAgent[]>([]);
  const [loading,   setLoading]  = useState(true);
  const [error,     setError]    = useState<string | null>(null);
  const [search,    setSearch]   = useState("");
  const [statusFlt, setStatusFlt]= useState<"all" | SubAgent["status"]>("all");

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw   = localStorage.getItem("token");
      const token = raw ? JSON.parse(raw) : null;
      const res   = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || ""}/api/v1/agent/sub-agents`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: SubAgent[] = (json.data ?? json).map((a: any) => ({
        id:           String(a.id ?? a.agentId ?? ""),
        name:         String(a.name ?? a.fullName ?? "—"),
        phone:        String(a.phone ?? a.phoneNumber ?? "—"),
        status:       (a.status ?? "active") as SubAgent["status"],
        floatBalance: Number(a.floatBalance ?? a.balance ?? 0),
        totalCashIn:  Number(a.totalCashIn  ?? 0),
        totalCashOut: Number(a.totalCashOut ?? 0),
        lastActivity: String(a.lastActivity ?? a.updatedAt ?? "—"),
      }));
      setAgents(list);
    } catch {
      // Fall back to demo data silently
      setAgents(DEMO);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAgents(); }, [fetchAgents]);

  const scopedAgents = useMemo(
    () => filterByAdminRange(agents, selectedRange, (agent) => agent.lastActivity),
    [agents, selectedRange],
  );

  const visible = scopedAgents.filter(a =>
    (statusFlt === "all" || a.status === statusFlt) &&
    (a.name.toLowerCase().includes(search.toLowerCase()) ||
     a.id.toLowerCase().includes(search.toLowerCase()) ||
     a.phone.includes(search)),
  );

  const PAGE_SIZE  = 15;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ── KPI summary ────────────────────────────────────────────────────────
  const totalFloat   = scopedAgents.reduce((s, a) => s + a.floatBalance,  0);
  const activeCount  = scopedAgents.filter(a => a.status === "active").length;
  const lowFloat     = scopedAgents.filter(a => a.floatBalance < 5000 && a.status === "active").length;

  return (
    <Fragment>
      <Pageheader
        currentpage="Sub-Agents"
        activepage="Agent Network"
        mainpage="Sub-Agents"
      />

      <div className="p-4 md:p-6 space-y-6">
        <AdminDateRangeBar description="Track sub-agent balances and activity using the same shared date range across role pages." />

        {/* ── KPI row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:`${rangeMeta.shortLabel} Sub-Agents`, value: scopedAgents.length, icon:"bx bx-group", bg:"bg-blue-50 dark:bg-blue-500/10", icon_c:"text-blue-600" },
            { label:"Active",            value: activeCount,            icon:"bx bx-check-circle",  bg:"bg-green-50 dark:bg-green-500/10", icon_c:"text-green-600" },
            { label:"Low Float",         value: lowFloat,               icon:"bx bx-error-circle",  bg:"bg-yellow-50 dark:bg-yellow-500/10", icon_c:"text-yellow-600" },
            { label:"Total Float Out",   value: fmtRWF(totalFloat),     icon:"bx bx-wallet-alt",    bg:"bg-purple-50 dark:bg-purple-500/10", icon_c:"text-purple-600" },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-white/70 dark:bg-white/10 ${k.icon_c}`}>
                <i className={`${k.icon} text-xl`}></i>
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50 mt-0.5">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
              placeholder="Search by name, ID or phone…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            value={statusFlt}
            onChange={e => setStatusFlt(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <button
            onClick={fetchAgents}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition flex items-center gap-2"
          >
            <i className="bx bx-refresh text-base"></i> Refresh
          </button>
        </div>

        {/* ── Table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <i className="bx bx-wifi-off text-5xl mb-3 text-red-400"></i>
              <p className="text-base font-medium text-red-500 mb-4">{error}</p>
              <button onClick={fetchAgents} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium">Retry</button>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <i className="bx bx-group text-5xl mb-3"></i>
              <p className="text-base font-medium">No sub-agents found</p>
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700">
                    <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                    {["Agent","Phone","Float Balance","Cash In (Total)","Cash Out (Total)","Last Activity","Status",""].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                  {paged.map((a, index) => (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safePage, PAGE_SIZE)}</td>
                      {/* Name + ID */}
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white whitespace-nowrap">{a.name}</p>
                        <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{a.id}</p>
                      </td>
                      {/* Phone */}
                      <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 whitespace-nowrap">{a.phone}</td>
                      {/* Float Balance */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-semibold ${BALANCE_COLOR(a.floatBalance)}`}>{fmtRWF(a.floatBalance)}</span>
                        {a.floatBalance < 5000 && a.status === "active" && (
                          <span className="ml-2 text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">Low</span>
                        )}
                      </td>
                      {/* Cash In */}
                      <td className="px-4 py-3 text-gray-700 dark:text-zinc-300 whitespace-nowrap">{fmtRWF(a.totalCashIn)}</td>
                      {/* Cash Out */}
                      <td className="px-4 py-3 text-gray-700 dark:text-zinc-300 whitespace-nowrap">{fmtRWF(a.totalCashOut)}</td>
                      {/* Last Activity */}
                      <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 whitespace-nowrap text-xs">{a.lastActivity}</td>
                      {/* Status */}
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[a.status]}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {a.status}
                        </span>
                      </td>
                      {/* Actions */}
                      <td className="px-4 py-3">
                        <a
                          href={`${import.meta.env.BASE_URL}agent/float`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap"
                        >
                          <i className="bx bx-transfer-alt text-sm"></i> Top-Up Float
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={safePage}
              totalPages={totalPages}
              totalItems={visible.length}
              pageSize={PAGE_SIZE}
              onChange={setPage}
              itemLabel="sub-agents"
            />
            </>
          )}
        </div>

        {/* ── Low float warning ── */}
        {!loading && lowFloat > 0 && (
          <div className="flex items-start gap-3 bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/30 rounded-xl p-4">
            <i className="bx bx-error text-yellow-500 text-xl flex-shrink-0 mt-0.5"></i>
            <div>
              <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">
                {lowFloat} sub-agent{lowFloat > 1 ? "s have" : " has"} low float
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-0.5">
                Agents with less than RWF 5,000 may not be able to complete transactions.{" "}
                <a href={`${import.meta.env.BASE_URL}agent/float`} className="underline font-medium">Distribute float now →</a>
              </p>
            </div>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default SubAgents;
