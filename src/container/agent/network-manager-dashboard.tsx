import { FC, Fragment, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF, fmtK } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

const KPICard = ({ label, value, sub, icon, iconBg, trend, up }: any) => (
  <div className="bg-white dark:bg-bodybg2 rounded-xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
      <i className={`${icon} text-xl`}></i>
    </div>
    <div className="min-w-0">
      <p className="text-xs text-gray-500 dark:text-white/50 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">{value}</p>
      <div className="flex items-center gap-1 mt-0.5">
        <span className={`text-xs font-semibold ${up ? "text-green-600" : "text-red-500"}`}>{trend}</span>
        <span className="text-xs text-gray-400">{sub}</span>
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    active:    "bg-green-100 text-green-700",
    inactive:  "bg-yellow-100 text-yellow-700",
    suspended: "bg-red-100 text-red-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] ?? "bg-gray-100 text-gray-600"}`}>{status}</span>;
};

const NetworkManagerDashboard: FC = () => {
  const navigate = useNavigate();
  const { state, getAgentsByTerritory, getTodayTx, getWeekTx, getMonthTx, getNetworkFloatTotal, getLowFloatAgents } = useDemoStore();
  const [selectedTerritory, setSelectedTerritory] = useState<string>("all");

  const allAgents = state.agents;
  const activeAgents   = allAgents.filter((a) => a.status === "active");
  const inactiveAgents = allAgents.filter((a) => a.status === "inactive");
  const suspended      = allAgents.filter((a) => a.status === "suspended");
  const lowFloat       = getLowFloatAgents(20000);

  const todayTx = getTodayTx();
  const weekTx  = getWeekTx();
  const monthTx = getMonthTx();

  const todayVol = todayTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0);
  const weekVol  = weekTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0);

  // Territory breakdown
  const territoryStats = useMemo(() => state.territories.map((ter) => {
    const agents  = getAgentsByTerritory(ter.id);
    const active  = agents.filter((a) => a.status === "active").length;
    const floatTot = agents.reduce((s,a)=>s+a.floatBalance,0);
    const txCount  = getTodayTx().filter(t=>t.territoryId===ter.id).length;
    return { ...ter, agentCount: agents.length, active, floatTot, txCount };
  }), [state]);

  // Weekly volume trend (last 7 days)
  const weeklyTrend = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d;
    });
    return days.map((day) => {
      const label = day.toLocaleDateString("en", { weekday: "short" });
      const txs   = state.transactions.filter((t) => {
        const td = new Date(t.date);
        return td.getDate()===day.getDate() && td.getMonth()===day.getMonth() && t.status==="completed";
      });
      return { label, vol: txs.reduce((s,t)=>s+t.amount,0) };
    });
  }, [state.transactions]);

  const barOptions: any = {
    chart: { type: "bar", toolbar: { show: false }, background: "transparent" },
    plotOptions: { bar: { borderRadius: 6, columnWidth: "55%" } },
    dataLabels: { enabled: false },
    colors: ["#6366f1"],
    xaxis: { categories: weeklyTrend.map(d=>d.label), axisBorder:{show:false}, axisTicks:{show:false} },
    yaxis: { labels: { formatter: (v:number)=>fmtK(v) } },
    grid: { borderColor:"#f1f5f9", strokeDashArray:3 },
    theme: { mode: "light" },
  };

  // Agent status donut
  const donutOptions: any = {
    chart: { type: "donut", toolbar: { show: false } },
    labels: ["Active","Inactive","Suspended"],
    colors: ["#22c55e","#f59e0b","#ef4444"],
    dataLabels: { enabled: false },
    legend: { position: "bottom", fontSize: "12px" },
    plotOptions: { pie: { donut: { size: "70%" } } },
  };

  // Per-territory float distribution
  const floatPieOptions: any = {
    chart: { type: "pie", toolbar: { show: false } },
    labels: state.territories.map(t=>t.name),
    colors: ["#6366f1","#06b6d4","#f59e0b"],
    dataLabels: { enabled: false },
    legend: { position: "bottom", fontSize: "11px" },
  };

  return (
    <Fragment>
      <Pageheader currentpage="Network Command Center" activepage="Network Manager" mainpage="Command Center" />

      <div className="space-y-6">

        {/* Action Bar */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500 dark:text-white/50">
            {allAgents.length} agents across {state.territories.length} territories
          </p>
          <button
            onClick={() => navigate(`${import.meta.env.BASE_URL}network/recruitment`)}
            className="bg-indigo-600 hover:bg-indigo-700 transition text-white text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2"
          >
            <i className="bx bx-user-plus" /> Recruit New Agent
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard label="Total Agents"    value={String(allAgents.length)}         sub="all statuses"    icon="bx bx-group"         iconBg="bg-blue-100 text-blue-600"   trend={`${activeAgents.length} active`} up={true}  />
          <KPICard label="Network Float"   value={`RWF ${fmtK(getNetworkFloatTotal())}`} sub="total balance"  icon="bx bx-wallet"        iconBg="bg-purple-100 text-purple-600" trend="live"               up={true}  />
          <KPICard label="Volume Today"    value={`RWF ${fmtK(todayVol)}`}          sub="completed txns"  icon="bx bx-transfer"      iconBg="bg-teal-100 text-teal-600"   trend={`${todayTx.length} txns`}    up={true}  />
          <KPICard label="Low Float Alerts" value={String(lowFloat.length)}         sub="below RWF 20k"   icon="bx bx-error-circle"  iconBg="bg-red-100 text-red-600"     trend="needs attention"             up={false} />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Volume Trend */}
          <div className="lg:col-span-2 bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-white">Weekly Transaction Volume</h3>
                <p className="text-xs text-gray-400 mt-0.5">All territories · completed only</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900 dark:text-white">{`RWF ${fmtK(weekVol)}`}</p>
                <p className="text-xs text-gray-400">this week</p>
              </div>
            </div>
            <ReactApexChart
              type="bar"
              series={[{ name: "Volume", data: weeklyTrend.map(d=>d.vol) }]}
              options={barOptions}
              height={220}
            />
          </div>

          {/* Agent Status Donut */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Agent Status</h3>
            <p className="text-xs text-gray-400 mb-3">Network-wide distribution</p>
            <ReactApexChart
              type="donut"
              series={[activeAgents.length, inactiveAgents.length, suspended.length]}
              options={donutOptions}
              height={220}
            />
          </div>
        </div>

        {/* Territory Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {territoryStats.map((ter) => (
            <div key={ter.id} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-gray-800 dark:text-white">{ter.name}</h4>
                  <p className="text-xs text-gray-400 mt-0.5">{ter.coordinatorName}</p>
                </div>
                <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                  {ter.active}/{ter.agentCount} active
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 dark:bg-bodybg rounded-lg p-3">
                  <p className="text-xs text-gray-400">Float Total</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{fmtRWF(ter.floatTot)}</p>
                </div>
                <div className="bg-gray-50 dark:bg-bodybg rounded-lg p-3">
                  <p className="text-xs text-gray-400">Txns Today</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{ter.txCount}</p>
                </div>
              </div>
              {/* Float bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>Float share</span>
                  <span>{Math.round((ter.floatTot / Math.max(getNetworkFloatTotal(), 1)) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                  <div className="h-1.5 bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.round((ter.floatTot / Math.max(getNetworkFloatTotal(), 1)) * 100)}%` }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Row: Float Distribution Pie + Top Agents */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Float distribution by territory */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Float Distribution</h3>
            <p className="text-xs text-gray-400 mb-3">By territory</p>
            <ReactApexChart
              type="pie"
              series={territoryStats.map(t=>t.floatTot)}
              options={floatPieOptions}
              height={260}
            />
          </div>

          {/* Top performing agents */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Top Agents</h3>
            <p className="text-xs text-gray-400 mb-3">By transaction volume</p>
            <div className="space-y-3">
              {[...allAgents].sort((a,b)=>b.totalVolume-a.totalVolume).slice(0,6).map((agent, i) => (
                <div key={agent.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 w-5">#{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{agent.name}</p>
                      <StatusBadge status={agent.status} />
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                      <div className="h-1.5 bg-indigo-500 rounded-full" style={{ width: `${Math.min(100,(agent.totalVolume/allAgents[0].totalVolume)*100)}%` }}></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{fmtRWF(agent.totalVolume)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Low Float Alert Table */}
        {lowFloat.length > 0 && (
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-red-100 dark:border-red-500/20 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <i className="bx bx-error-circle text-red-500 text-xl"></i>
              <h3 className="font-semibold text-gray-800 dark:text-white">Low Float Agents ({lowFloat.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-100 dark:border-defaultborder/10">
                    <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                    <th className="pb-2 font-semibold text-gray-500">Agent</th>
                    <th className="pb-2 font-semibold text-gray-500">Territory</th>
                    <th className="pb-2 font-semibold text-gray-500">Sector</th>
                    <th className="pb-2 font-semibold text-gray-500">Float Balance</th>
                    <th className="pb-2 font-semibold text-gray-500">Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {lowFloat.map((a, index) => {
                    const ter = state.territories.find(t=>t.id===a.territoryId);
                    const sec = state.sectors.find(s=>s.id===a.sectorId);
                    return (
                      <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, lowFloat.length || 1)}</td>
                        <td className="py-2.5 font-medium text-gray-800 dark:text-white">{a.name}</td>
                        <td className="py-2.5 text-gray-500">{ter?.name}</td>
                        <td className="py-2.5 text-gray-500">{sec?.name}</td>
                        <td className="py-2.5">
                          <span className="text-red-600 font-semibold">{fmtRWF(a.floatBalance)}</span>
                        </td>
                        <td className="py-2.5 text-gray-400">{a.lastActive}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recent Transactions */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
            <span className="text-xs text-gray-400">Last 10 across network</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-gray-100 dark:border-defaultborder/10">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  <th className="pb-2 font-semibold text-gray-500">ID</th>
                  <th className="pb-2 font-semibold text-gray-500">Agent</th>
                  <th className="pb-2 font-semibold text-gray-500">Type</th>
                  <th className="pb-2 font-semibold text-gray-500">Amount</th>
                  <th className="pb-2 font-semibold text-gray-500">Status</th>
                  <th className="pb-2 font-semibold text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {state.transactions.slice(0,10).map((tx, index) => {
                  const typeLabel: Record<string,string> = { cash_in:"Cash In", cash_out:"Cash Out", float_purchase:"Float Purchase", float_loan:"Float Loan", float_distribution:"Distribution" };
                  const statusColor: Record<string,string> = { completed:"text-green-600 bg-green-50", pending:"text-yellow-600 bg-yellow-50", failed:"text-red-600 bg-red-50" };
                  return (
                    <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, Math.min(state.transactions.length, 10) || 1)}</td>
                      <td className="py-2.5 font-mono text-xs text-gray-500">{tx.id}</td>
                      <td className="py-2.5 font-medium text-gray-800 dark:text-white">{tx.agentName}</td>
                      <td className="py-2.5 text-gray-600">{typeLabel[tx.type]}</td>
                      <td className="py-2.5 font-semibold text-gray-800 dark:text-white">{fmtRWF(tx.amount)}</td>
                      <td className="py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor[tx.status]}`}>{tx.status}</span></td>
                      <td className="py-2.5 text-xs text-gray-400">{new Date(tx.date).toLocaleString("en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</td>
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

export default NetworkManagerDashboard;
