/**
 * TC — SECTOR CHAMPIONS PAGE
 * Single purpose: view all sector champions and agents under each.
 */
import { FC, Fragment, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { useAuth } from "../../components/common/contextapi";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

const StatusBadge = ({ status }: { status: string }) => {
  const c: Record<string, string> = {
    active:    "bg-green-100 text-green-700",
    inactive:  "bg-yellow-100 text-yellow-700",
    suspended: "bg-red-100 text-red-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c[status] ?? "bg-gray-100 text-gray-600"}`}>{status}</span>;
};

const TCSectors: FC = () => {
  const { user } = useAuth();
  const { state, getAgentsByTerritory, getSectorsByTerritory } = useDemoStore();

  const myTerritoryId = user?.territoryId ?? state.territories[0]?.id ?? "TER-01";
  const myAgents  = getAgentsByTerritory(myTerritoryId);
  const mySectors = getSectorsByTerritory(myTerritoryId);

  const sectors = useMemo(() => mySectors.map(sec => {
    const agents = myAgents.filter(a => a.sectorId === sec.id);
    const active = agents.filter(a => a.status === "active").length;
    const volume = agents.reduce((s, a) => s + a.totalVolume, 0);
    return { ...sec, agents, active, volume };
  }), [mySectors, myAgents]);

  return (
    <Fragment>
      <Pageheader currentpage="Sector Champions" activepage="Territory Coordinator" mainpage="Sector Champions" />

      <div className="space-y-5">

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{sectors.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wide">Sectors</p>
          </div>
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{myAgents.length}</p>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wide">Total Agents</p>
          </div>
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-green-600">{myAgents.filter(a => a.status === "active").length}</p>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wide">Active Agents</p>
          </div>
        </div>

        {/* One card per sector */}
        {sectors.map(sec => (
          <div key={sec.id} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 shadow-sm overflow-hidden">

            {/* Champion Header */}
            <div className="p-5 border-b border-gray-100 dark:border-defaultborder/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                  <i className="bx bx-user text-indigo-600 text-xl"></i>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 dark:text-white">{sec.championName}</h3>
                  <p className="text-xs text-gray-400">{sec.name} · Sector Champion</p>
                </div>
              </div>
              <div className="flex gap-6 text-sm text-center">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{sec.agents.length}</p>
                  <p className="text-xs text-gray-400">Agents</p>
                </div>
                <div>
                  <p className="font-bold text-green-600">{sec.active}</p>
                  <p className="text-xs text-gray-400">Active</p>
                </div>
                <div>
                  <p className="font-bold text-indigo-600">{fmtRWF(sec.volume)}</p>
                  <p className="text-xs text-gray-400">Total Volume</p>
                </div>
              </div>
            </div>

            {/* Agent list under this champion */}
            {sec.agents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-bodybg text-left">
                      <th className={`px-5 py-2.5 ${TABLE_NO_HEADER_CLASS}`}>No.</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Agent</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Phone</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Status</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Float Balance</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Total Volume</th>
                      <th className="px-5 py-2.5 font-semibold text-gray-500 text-xs">Last Active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.agents.map((a, index) => (
                      <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                        <td className={`${TABLE_NO_CELL_CLASS} px-5`}>{getRowNumber(index, 1, sec.agents.length || 1)}</td>
                        <td className="px-5 py-3 font-medium text-gray-800 dark:text-white">{a.name}</td>
                        <td className="px-5 py-3 text-xs text-gray-500">{a.phone}</td>
                        <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                        <td className="px-5 py-3">
                          <span className={`font-semibold ${a.floatBalance < 20000 ? "text-red-600" : "text-gray-800 dark:text-white"}`}>
                            {fmtRWF(a.floatBalance)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-gray-700 dark:text-white/80">{fmtRWF(a.totalVolume)}</td>
                        <td className="px-5 py-3 text-xs text-gray-400">{a.lastActive}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-4 text-sm text-gray-400">No agents assigned to this sector yet.</p>
            )}

          </div>
        ))}

        {sectors.length === 0 && (
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-10 text-center shadow-sm">
            <p className="text-gray-400">No sectors found for your territory.</p>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default TCSectors;
