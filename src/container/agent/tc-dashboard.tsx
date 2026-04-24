/**
 * TERRITORY COORDINATOR — DASHBOARD
 * Single purpose: high-level territory health overview.
 * Shows: Total Agents, Sector Champions, Weekly Volume, Open Issues.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtK } from "../../store/demoStore";
import { useAuth } from "../../components/common/contextapi";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

const KPI = ({ label, value, sub, icon, bg }: { label: string; value: string; sub: string; icon: string; bg: string }) => (
  <div className="bg-white dark:bg-bodybg2 rounded-xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
    <div className="flex items-center justify-between mb-3">
      <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">{label}</p>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${bg}`}>
        <i className={`${icon} text-lg`}></i>
      </div>
    </div>
    <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    <p className="text-xs text-gray-400 mt-1">{sub}</p>
  </div>
);

const TCDashboard: FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, getAgentsByTerritory, getSectorsByTerritory, getLowFloatAgents } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  // Determine which territory this TC manages
  const myTerritoryId = user?.territoryId ?? state.territories[0]?.id ?? "TER-01";
  const myTerritory   = state.territories.find(t => t.id === myTerritoryId);

  const myAgents  = getAgentsByTerritory(myTerritoryId);
  const mySectors = getSectorsByTerritory(myTerritoryId);
  const territoryTransactions = useMemo(
    () => filterByAdminRange(
      state.transactions.filter((transaction) => transaction.territoryId === myTerritoryId),
      selectedRange,
      (transaction) => transaction.date,
    ),
    [myTerritoryId, selectedRange, state.transactions],
  );
  const transactingAgentIds = useMemo(
    () => new Set(territoryTransactions.map((transaction) => transaction.agentId)),
    [territoryTransactions],
  );
  const scopedAgents = useMemo(
    () => myAgents.filter((agent) => transactingAgentIds.has(agent.id)),
    [myAgents, transactingAgentIds],
  );
  const lowFloat  = getLowFloatAgents(20000).filter((agent) => agent.territoryId === myTerritoryId && transactingAgentIds.has(agent.id));
  const suspended = scopedAgents.filter((agent) => agent.status === "suspended");

  const rangeVol    = territoryTransactions.filter((transaction) => transaction.status === "completed").reduce((sum, transaction) => sum + transaction.amount, 0);
  const openIssues = lowFloat.length + suspended.length;

  const sectorSummary = useMemo(() => mySectors.map(sec => {
    const agents = scopedAgents.filter(a => a.sectorId === sec.id);
    const active = agents.filter(a => a.status === "active").length;
    return { id: sec.id, name: sec.name, championName: sec.championName, total: agents.length, active };
  }), [mySectors, scopedAgents]);

  const SEC_PAGE_SIZE   = 10;
  const [secPage, setSecPage] = useState(1);
  const secTotalPages = Math.max(1, Math.ceil(sectorSummary.length / SEC_PAGE_SIZE));
  const safSecPage    = Math.min(secPage, secTotalPages);
  const pagedSectors  = sectorSummary.slice((safSecPage - 1) * SEC_PAGE_SIZE, safSecPage * SEC_PAGE_SIZE);

  return (
    <Fragment>
      <Pageheader currentpage={`${myTerritory?.name ?? "Territory"} — Dashboard`} activepage="Territory Coordinator" mainpage="Dashboard" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Apply one shared range across territory KPIs, sector activity, and issue monitoring." />

        {/* Territory Banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-5 text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Territory</p>
            <h2 className="text-xl font-bold mt-0.5">{myTerritory?.name ?? "Your Territory"}</h2>
            <p className="text-white/70 text-sm mt-0.5">Coordinator: {myTerritory?.coordinatorName} · {rangeMeta.label}</p>
          </div>
          <button
            onClick={() => navigate(`${import.meta.env.BASE_URL}network/recruitment`)}
            className="bg-white/20 hover:bg-white/30 transition text-white text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2 whitespace-nowrap"
          >
            <i className="bx bx-user-plus" /> Recruit Agent
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPI label="Total Agents"     value={String(scopedAgents.length)}  sub={`${scopedAgents.filter(a => a.status === "active").length} active`} icon="bx bx-group"        bg="bg-indigo-100 text-indigo-600" />
          <KPI label="Sector Champions" value={String(mySectors.length)} sub={`across ${mySectors.length} sectors`}                          icon="bx bx-sitemap"      bg="bg-purple-100 text-purple-600" />
          <KPI label={`${rangeMeta.shortLabel} Volume`} value={`RWF ${fmtK(rangeVol)}`} sub={`${territoryTransactions.length} transactions`} icon="bx bx-transfer" bg="bg-teal-100 text-teal-600" />
          <KPI label="Open Issues"      value={String(openIssues)}       sub="low float + suspended agents"                                   icon="bx bx-error-circle" bg={openIssues > 0 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"} />
        </div>

        {/* Sector Summary Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Sector Overview</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  <th className="pb-2 font-semibold text-gray-500 text-xs">Sector</th>
                  <th className="pb-2 font-semibold text-gray-500 text-xs">Champion</th>
                  <th className="pb-2 font-semibold text-gray-500 text-xs">Agents</th>
                  <th className="pb-2 font-semibold text-gray-500 text-xs">Active</th>
                  <th className="pb-2 font-semibold text-gray-500 text-xs">Rate</th>
                </tr>
              </thead>
              <tbody>
                {pagedSectors.map((sec, index) => (
                  <tr key={sec.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safSecPage, SEC_PAGE_SIZE)}</td>
                    <td className="py-3 font-medium text-gray-800 dark:text-white">{sec.name}</td>
                    <td className="py-3 text-gray-600 dark:text-white/70">{sec.championName}</td>
                    <td className="py-3 text-gray-700 dark:text-white/80">{sec.total}</td>
                    <td className="py-3 text-green-600 font-semibold">{sec.active}</td>
                    <td className="py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${sec.total > 0 && (sec.active / sec.total) > 0.7 ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                        {sec.total > 0 ? Math.round((sec.active / sec.total) * 100) : 0}%
                      </span>
                    </td>
                  </tr>
                ))}
                {sectorSummary.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-gray-400 text-sm">No sectors found for this territory.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={safSecPage}
            totalPages={secTotalPages}
            totalItems={sectorSummary.length}
            pageSize={SEC_PAGE_SIZE}
            onChange={setSecPage}
            itemLabel="sectors"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default TCDashboard;
