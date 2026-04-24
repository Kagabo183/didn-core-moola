import { FC, Fragment, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF, fmtK } from "../../store/demoStore";
import TablePagination from "../../components/common/table-pagination";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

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
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const allAgents = state.agents;
  const filteredTx = useMemo(
    () => filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date),
    [selectedRange, state.transactions],
  );
  const completedTx = useMemo(
    () => filteredTx.filter((transaction) => transaction.status === "completed"),
    [filteredTx],
  );
  const rangeAgentIds = useMemo(
    () => new Set(filteredTx.map((transaction) => transaction.agentId)),
    [filteredTx],
  );
  const rangeAgents = useMemo(
    () => allAgents.filter((agent) => rangeAgentIds.has(agent.id)),
    [allAgents, rangeAgentIds],
  );
  const activeAgents   = rangeAgents.filter((agent) => agent.status === "active");
  const inactiveAgents = rangeAgents.filter((agent) => agent.status === "inactive");
  const suspended      = rangeAgents.filter((agent) => agent.status === "suspended");
  const lowFloat       = rangeAgents.filter((agent) => agent.floatBalance < 20000 && agent.status !== "suspended");
  const rangeFloatTotal = rangeAgents.reduce((sum, agent) => sum + agent.floatBalance, 0);
  const selectedVol = completedTx.reduce((sum, transaction) => sum + transaction.amount, 0);

  const chartData = useMemo(() => {
    const now = new Date();

    if (selectedRange === "daily") {
      const buckets = Array.from({ length: 24 }, (_, hour) => ({
        label: `${String(hour).padStart(2, "0")}:00`,
        vol: 0,
      }));

      completedTx.forEach((transaction) => {
        const hour = new Date(transaction.date).getHours();
        buckets[hour].vol += transaction.amount;
      });

      return buckets;
    }

    if (selectedRange === "weekly" || selectedRange === "monthly") {
      const totalDays = selectedRange === "weekly" ? 7 : 30;
      const buckets = Array.from({ length: totalDays }, (_, index) => {
        const bucketDate = new Date(now);
        bucketDate.setDate(now.getDate() - (totalDays - index - 1));
        bucketDate.setHours(0, 0, 0, 0);

        return {
          key: bucketDate.toDateString(),
          label: selectedRange === "weekly"
            ? bucketDate.toLocaleDateString("en", { weekday: "short" })
            : bucketDate.toLocaleDateString("en", { month: "short", day: "numeric" }),
          vol: 0,
        };
      });

      const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
      completedTx.forEach((transaction) => {
        const bucketKey = new Date(transaction.date).toDateString();
        const bucket = bucketMap.get(bucketKey);
        if (bucket) bucket.vol += transaction.amount;
      });

      return buckets.map(({ label, vol }) => ({ label, vol }));
    }

    if (selectedRange === "quarterly") {
      const startOfWeek = (date: Date) => {
        const next = new Date(date);
        const day = next.getDay();
        const diff = (day + 6) % 7;
        next.setDate(next.getDate() - diff);
        next.setHours(0, 0, 0, 0);
        return next;
      };

      const currentWeek = startOfWeek(now);
      const buckets = Array.from({ length: 13 }, (_, index) => {
        const bucketDate = new Date(currentWeek);
        bucketDate.setDate(currentWeek.getDate() - ((12 - index) * 7));
        return {
          key: bucketDate.toISOString(),
          label: `W${index + 1}`,
          vol: 0,
        };
      });

      const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
      completedTx.forEach((transaction) => {
        const bucketKey = startOfWeek(new Date(transaction.date)).toISOString();
        const bucket = bucketMap.get(bucketKey);
        if (bucket) bucket.vol += transaction.amount;
      });

      return buckets.map(({ label, vol }) => ({ label, vol }));
    }

    const buckets = Array.from({ length: 12 }, (_, index) => {
      const bucketDate = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
      return {
        key: `${bucketDate.getFullYear()}-${bucketDate.getMonth()}`,
        label: bucketDate.toLocaleDateString("en", { month: "short" }),
        vol: 0,
      };
    });

    const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));
    completedTx.forEach((transaction) => {
      const bucketDate = new Date(transaction.date);
      const bucketKey = `${bucketDate.getFullYear()}-${bucketDate.getMonth()}`;
      const bucket = bucketMap.get(bucketKey);
      if (bucket) bucket.vol += transaction.amount;
    });

    return buckets.map(({ label, vol }) => ({ label, vol }));
  }, [completedTx, selectedRange]);

  const chartTitle = selectedRange === "daily"
    ? "Hourly Transaction Volume"
    : selectedRange === "quarterly"
      ? "Weekly Transaction Volume"
      : selectedRange === "yearly"
        ? "Monthly Transaction Volume"
        : "Daily Transaction Volume";

  // Territory breakdown
  const territoryStats = useMemo(() => state.territories.map((ter) => {
    const agents  = rangeAgents.filter((agent) => agent.territoryId === ter.id);
    const active  = agents.filter((a) => a.status === "active").length;
    const floatTot = agents.reduce((sum, agent)=>sum + agent.floatBalance,0);
    const txCount  = filteredTx.filter((transaction)=>transaction.territoryId===ter.id).length;
    return { ...ter, agentCount: agents.length, active, floatTot, txCount };
  }), [state.territories, rangeAgents, filteredTx]);

  const topAgents = useMemo(() => {
    const volumes = new Map<string, { volume: number; txCount: number }>();

    filteredTx.forEach((transaction) => {
      const current = volumes.get(transaction.agentId) ?? { volume: 0, txCount: 0 };
      volumes.set(transaction.agentId, {
        volume: current.volume + (transaction.status === "completed" ? transaction.amount : 0),
        txCount: current.txCount + 1,
      });
    });

    return rangeAgents
      .map((agent) => ({
        ...agent,
        rangeVolume: volumes.get(agent.id)?.volume ?? 0,
      }))
      .filter((agent) => agent.rangeVolume > 0)
      .sort((left, right) => right.rangeVolume - left.rangeVolume)
      .slice(0, 6);
  }, [filteredTx, rangeAgents]);

  const LOW_FLOAT_PAGE_SIZE = 15;
  const TX_PAGE_SIZE        = 20;
  const [lowFloatPage, setLowFloatPage]   = useState(1);
  const [recentTxPage, setRecentTxPage]   = useState(1);
  const lowFloatTotalPages = Math.max(1, Math.ceil(lowFloat.length / LOW_FLOAT_PAGE_SIZE));
  const safeLowFloatPage   = Math.min(lowFloatPage, lowFloatTotalPages);
  const pagedLowFloat      = lowFloat.slice((safeLowFloatPage - 1) * LOW_FLOAT_PAGE_SIZE, safeLowFloatPage * LOW_FLOAT_PAGE_SIZE);
  const recentTxTotalPages = Math.max(1, Math.ceil(filteredTx.length / TX_PAGE_SIZE));
  const safeRecentTxPage   = Math.min(recentTxPage, recentTxTotalPages);
  const pagedRecentTx      = filteredTx.slice((safeRecentTxPage - 1) * TX_PAGE_SIZE, safeRecentTxPage * TX_PAGE_SIZE);

  const barOptions: any = {
    chart: { type: "bar", toolbar: { show: false }, background: "transparent" },
    plotOptions: { bar: { borderRadius: 6, columnWidth: "55%" } },
    dataLabels: { enabled: false },
    colors: ["#6366f1"],
    xaxis: { categories: chartData.map((bucket)=>bucket.label), axisBorder:{show:false}, axisTicks:{show:false} },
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
        <AdminDateRangeBar description="Use one shared date range across all admin and network management views." />

        {/* Action Bar */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500 dark:text-white/50">
            {rangeAgents.length} agents across {state.territories.length} territories · {rangeMeta.label}
          </p>
          <button
            onClick={() => navigate(`${import.meta.env.BASE_URL}network/recruitment`)}
            className="bg-indigo-600 hover:bg-indigo-700 transition text-white text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2"
          >
            <i className="bx bx-user-plus" /> Recruit New Agent
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard label="Total Agents"    value={String(rangeAgents.length)}       sub={rangeMeta.label}  icon="bx bx-group"         iconBg="bg-blue-100 text-blue-600"   trend={`${activeAgents.length} active`} up={true}  />
          <KPICard label="Network Float"   value={`RWF ${fmtK(rangeFloatTotal)}`}   sub="tracked agents" icon="bx bx-wallet"        iconBg="bg-purple-100 text-purple-600" trend={rangeMeta.shortLabel}       up={true}  />
          <KPICard label={`${rangeMeta.shortLabel} Volume`} value={`RWF ${fmtK(selectedVol)}`} sub="completed txns" icon="bx bx-transfer" iconBg="bg-teal-100 text-teal-600" trend={`${filteredTx.length} txns`} up={true}  />
          <KPICard label="Low Float Alerts" value={String(lowFloat.length)}         sub="below RWF 20k"   icon="bx bx-error-circle"  iconBg="bg-red-100 text-red-600"     trend="needs attention"             up={false} />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Volume Trend */}
          <div className="lg:col-span-2 bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-white">{chartTitle}</h3>
                <p className="text-xs text-gray-400 mt-0.5">All territories · completed only · {rangeMeta.label}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900 dark:text-white">{`RWF ${fmtK(selectedVol)}`}</p>
                <p className="text-xs text-gray-400">{rangeMeta.shortLabel}</p>
              </div>
            </div>
            <ReactApexChart
              type="bar"
              series={[{ name: "Volume", data: chartData.map((bucket)=>bucket.vol) }]}
              options={barOptions}
              height={220}
            />
          </div>

          {/* Agent Status Donut */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Agent Status</h3>
            <p className="text-xs text-gray-400 mb-3">Network-wide distribution · {rangeMeta.label}</p>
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
                  <p className="text-xs text-gray-400">Txns In Range</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{ter.txCount}</p>
                </div>
              </div>
              {/* Float bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>Float share</span>
                  <span>{Math.round((ter.floatTot / Math.max(rangeFloatTotal, 1)) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                  <div className="h-1.5 bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.round((ter.floatTot / Math.max(rangeFloatTotal, 1)) * 100)}%` }}></div>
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
            <p className="text-xs text-gray-400 mb-3">By transaction volume · {rangeMeta.label}</p>
            <div className="space-y-3">
              {topAgents.map((agent, i) => (
                <div key={agent.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 w-5">#{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{agent.name}</p>
                      <StatusBadge status={agent.status} />
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                      <div className="h-1.5 bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, (agent.rangeVolume / (topAgents[0]?.rangeVolume || 1)) * 100)}%` }}></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{fmtRWF(agent.rangeVolume)}</p>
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
                  {pagedLowFloat.map((a, index) => {
                    const ter = state.territories.find(t=>t.id===a.territoryId);
                    const sec = state.sectors.find(s=>s.id===a.sectorId);
                    return (
                      <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safeLowFloatPage, LOW_FLOAT_PAGE_SIZE)}</td>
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
            <TablePagination
              page={safeLowFloatPage}
              totalPages={lowFloatTotalPages}
              totalItems={lowFloat.length}
              pageSize={LOW_FLOAT_PAGE_SIZE}
              onChange={setLowFloatPage}
              itemLabel="agents"
            />
          </div>
        )}

        {/* Recent Transactions */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
            <span className="text-xs text-gray-400">Last {TX_PAGE_SIZE} across network · {rangeMeta.label}</span>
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
                {pagedRecentTx.map((tx, index) => {
                  const typeLabel: Record<string,string> = { cash_in:"Cash In", cash_out:"Cash Out", float_purchase:"Float Purchase", float_loan:"Float Loan", float_distribution:"Distribution" };
                  const statusColor: Record<string,string> = { completed:"text-green-600 bg-green-50", pending:"text-yellow-600 bg-yellow-50", failed:"text-red-600 bg-red-50" };
                  return (
                    <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safeRecentTxPage, TX_PAGE_SIZE)}</td>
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
          <TablePagination
            page={safeRecentTxPage}
            totalPages={recentTxTotalPages}
            totalItems={filteredTx.length}
            pageSize={TX_PAGE_SIZE}
            onChange={setRecentTxPage}
            itemLabel="transactions"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default NetworkManagerDashboard;
