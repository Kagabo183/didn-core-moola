/**
 * TC — AGENTS PAGE
 * Single purpose: view, search, and filter all agents in the territory.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { useAuth } from "../../components/common/contextapi";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "../admin/admin-date-range";

const StatusBadge = ({ status }: { status: string }) => {
  const c: Record<string, string> = {
    active:    "bg-green-100 text-green-700",
    inactive:  "bg-yellow-100 text-yellow-700",
    suspended: "bg-red-100 text-red-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c[status] ?? "bg-gray-100 text-gray-600"}`}>{status}</span>;
};

const TCAgents: FC = () => {
  const { user } = useAuth();
  const { state, getAgentsByTerritory, getSectorsByTerritory } = useDemoStore();
  const { selectedRange } = useAdminDateRange();

  const myTerritoryId = user?.territoryId ?? state.territories[0]?.id ?? "TER-01";
  const myAgents  = getAgentsByTerritory(myTerritoryId);
  const mySectors = getSectorsByTerritory(myTerritoryId);
  const rangeTransactions = useMemo(
    () => filterByAdminRange(
      state.transactions.filter((transaction) => transaction.territoryId === myTerritoryId),
      selectedRange,
      (transaction) => transaction.date,
    ),
    [myTerritoryId, selectedRange, state.transactions],
  );
  const scopedAgentIds = useMemo(
    () => new Set(rangeTransactions.map((transaction) => transaction.agentId)),
    [rangeTransactions],
  );
  const scopedAgents = useMemo(
    () => myAgents.filter((agent) => scopedAgentIds.has(agent.id)),
    [myAgents, scopedAgentIds],
  );

  const [statusFilter, setStatusFilter] = useState("all");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [search, setSearch]             = useState("");
  const [page, setPage]                 = useState(1);

  const PAGE_SIZE  = 20;

  const filtered = useMemo(() => scopedAgents.filter(a => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (sectorFilter !== "all" && a.sectorId !== sectorFilter) return false;
    if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.phone.includes(search)) return false;
    return true;
  }), [scopedAgents, statusFilter, sectorFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const active    = scopedAgents.filter(a => a.status === "active").length;
  const inactive  = scopedAgents.filter(a => a.status === "inactive").length;
  const suspended = scopedAgents.filter(a => a.status === "suspended").length;

  return (
    <Fragment>
      <Pageheader currentpage="Agents" activepage="Territory Coordinator" mainpage="Agents" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Filter territory agents based on activity in the selected shared time range." />

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Active",    value: active,    color: "bg-green-100 text-green-700"  },
            { label: "Inactive",  value: inactive,  color: "bg-yellow-100 text-yellow-700" },
            { label: "Suspended", value: suspended, color: "bg-red-100 text-red-600"      },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{label}</span>
            </div>
          ))}
        </div>

        {/* Filters + Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex flex-wrap gap-3 mb-5">
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search agent name or phone…"
              className="form-control !rounded-lg !py-1.5 !text-sm flex-1 min-w-[12rem]"
            />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-control !rounded-lg !py-1.5 !text-sm w-36">
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
            <select value={sectorFilter} onChange={e => setSectorFilter(e.target.value)} className="form-control !rounded-lg !py-1.5 !text-sm w-44">
              <option value="all">All Sectors</option>
              {mySectors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <span className="text-xs text-gray-400 self-center">{filtered.length} agents</span>
            {totalPages > 1 && <span className="text-xs text-gray-400">Page {safePage}/{totalPages}</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Agent", "Phone", "Sector", "Status", "Float Balance", "Total Volume", "Txns", "Last Active"].map(h => (
                    <th key={h} className="pb-2 font-semibold text-gray-500 text-xs">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((a, index) => {
                  const sec = mySectors.find(s => s.id === a.sectorId);
                  return (
                    <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safePage, PAGE_SIZE)}</td>
                      <td className="py-3 font-medium text-gray-800 dark:text-white">{a.name}</td>
                      <td className="py-3 text-xs text-gray-500">{a.phone}</td>
                      <td className="py-3 text-xs text-gray-500">{sec?.name ?? "—"}</td>
                      <td className="py-3"><StatusBadge status={a.status} /></td>
                      <td className="py-3">
                        <span className={`font-semibold text-sm ${a.floatBalance < 20000 ? "text-red-600" : "text-gray-800 dark:text-white"}`}>
                          {fmtRWF(a.floatBalance)}
                        </span>
                      </td>
                      <td className="py-3 font-medium text-gray-700 dark:text-white/80">{fmtRWF(a.totalVolume)}</td>
                      <td className="py-3 text-gray-600">{a.txCount}</td>
                      <td className="py-3 text-xs text-gray-400">{a.lastActive}</td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-gray-400 text-sm">No agents match the selected filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            itemLabel="agents"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default TCAgents;
