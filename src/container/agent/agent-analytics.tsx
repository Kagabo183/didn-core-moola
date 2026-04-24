import { FC, Fragment, useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import { Link } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

const fmt = (n: number) => `RWF ${n.toLocaleString()}`;

// ─── Seed data ────────────────────────────────────────────────────────────────
const DAYS   = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CASH_IN  = [32000, 41000, 29000, 55000, 48000, 62000, 45000];
const CASH_OUT = [18000, 22000, 15000, 31000, 28000, 37000, 28000];
const TX_COUNT = [8, 11, 7, 15, 13, 18, 14];

interface DailyAnalyticsPoint {
  date: string;
  cashIn: number;
  cashOut: number;
  txCount: number;
  failedCount: number;
}

const DAILY_POINTS: DailyAnalyticsPoint[] = Array.from({ length: 35 }, (_, i) => {
  const now = new Date();
  const date = new Date(now);
  const daysAgo = 34 - i;
  date.setDate(now.getDate() - daysAgo);
  const pattern = i % 7;
  const cashIn = Math.max(8_000, CASH_IN[pattern] + ((i % 5) - 2) * 1_500);
  const cashOut = Math.max(5_000, CASH_OUT[pattern] + ((i % 4) - 1) * 1_200);
  const txCount = Math.max(1, TX_COUNT[pattern] + ((i % 6) - 2));
  const failedCount = Math.max(0, Math.round(txCount * 0.08) + ((i % 3) === 0 ? 1 : 0));

  return {
    date: date.toISOString(),
    cashIn,
    cashOut,
    txCount,
    failedCount,
  };
});

const weeklyChartOptions: ApexCharts.ApexOptions = {
  chart: { type: "area", toolbar: { show: false }, sparkline: { enabled: false } },
  dataLabels: { enabled: false },
  stroke: { curve: "smooth", width: 2 },
  fill: { type: "gradient", gradient: { shadeIntensity: 1, opacityFrom: 0.25, opacityTo: 0.02 } },
  xaxis: { categories: DAYS, labels: { style: { fontSize: "11px", colors: Array(7).fill("#9CA3AF") } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { formatter: (v) => `${(v / 1000).toFixed(0)}k`, style: { fontSize: "11px", colors: ["#9CA3AF"] } } },
  grid: { strokeDashArray: 4, borderColor: "#F3F4F6" },
  colors: ["#10B981", "#F97316"],
  legend: { position: "top", horizontalAlign: "right", fontSize: "12px" },
  tooltip: { y: { formatter: (v) => fmt(v) } },
};

// ─── Volume bar chart ─────────────────────────────────────────────────────────
const volBarOptions: ApexCharts.ApexOptions = {
  chart: { type: "bar", toolbar: { show: false } },
  plotOptions: { bar: { borderRadius: 6, columnWidth: "55%", distributed: false } },
  dataLabels: { enabled: false },
  xaxis: { categories: DAYS, labels: { style: { fontSize: "11px", colors: Array(7).fill("#9CA3AF") } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { style: { fontSize: "11px", colors: ["#9CA3AF"] } } },
  grid: { strokeDashArray: 4, borderColor: "#F3F4F6" },
  colors: ["#6366F1"],
  tooltip: { y: { formatter: (v) => `${v} transactions` } },
};

// ─── Smart insights ───────────────────────────────────────────────────────────
const INSIGHTS = [
  {
    icon: "bx bx-trending-up",
    color: "text-emerald-600",
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    border: "border-emerald-100 dark:border-emerald-800",
    title: "Strong weekend performance",
    body: "Saturday was your best day this week with RWF 62,000 in cash-in. Weekend demand is 35% above weekday average.",
  },
  {
    icon: "bx bx-error",
    color: "text-amber-600",
    bg: "bg-amber-50 dark:bg-amber-900/20",
    border: "border-amber-100 dark:border-amber-800",
    title: "Float may run low by midday",
    body: `Your float is currently RWF 22,000. Based on your daily average, you may need a top-up before 1 PM. Top up now to avoid interruptions.`,
    cta: { label: "Top Up Float", to: "float" },
  },
  {
    icon: "bx bx-bar-chart-alt-2",
    color: "text-blue-600",
    bg: "bg-blue-50 dark:bg-blue-900/20",
    border: "border-blue-100 dark:border-blue-800",
    title: "Tuesday activity drop detected",
    body: "Your transactions on Tuesday were 36% below your weekly average. Customers in your zone may be using other providers on that day.",
  },
];

const AgentAnalytics: FC = () => {
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const scoped = useMemo(
    () => filterByAdminRange(DAILY_POINTS, selectedRange, (point) => point.date),
    [selectedRange],
  );
  const view = useMemo(() => scoped.slice(-7), [scoped]);

  const labels = view.map((point) =>
    new Date(point.date).toLocaleDateString("en", { weekday: "short" }),
  );

  const weeklySeries = [
    { name: "Cash-In", data: view.map((point) => point.cashIn) },
    { name: "Cash-Out", data: view.map((point) => point.cashOut) },
  ];

  const volumeSeries = [{ name: "Transactions", data: view.map((point) => point.txCount) }];

  const chartCashIn = scoped.reduce((sum, point) => sum + point.cashIn, 0);
  const chartCashOut = scoped.reduce((sum, point) => sum + point.cashOut, 0);
  const chartTx = scoped.reduce((sum, point) => sum + point.txCount, 0);
  const chartFailed = scoped.reduce((sum, point) => sum + point.failedCount, 0);

  const stats = [
    { label: `${rangeMeta.shortLabel} Cash-In`, value: fmt(chartCashIn), icon: "bx bx-trending-up", bg: "bg-emerald-50 dark:bg-emerald-900/20", ic: "text-emerald-600", border: "border-emerald-100 dark:border-emerald-800" },
    { label: `${rangeMeta.shortLabel} Cash-Out`, value: fmt(chartCashOut), icon: "bx bx-trending-down", bg: "bg-orange-50 dark:bg-orange-900/20", ic: "text-orange-600", border: "border-orange-100 dark:border-orange-800" },
    { label: `${rangeMeta.shortLabel} Transactions`, value: chartTx.toLocaleString(), icon: "bx bx-receipt", bg: "bg-blue-50 dark:bg-blue-900/20", ic: "text-blue-600", border: "border-blue-100 dark:border-blue-800" },
    { label: `${rangeMeta.shortLabel} Failed`, value: chartFailed.toLocaleString(), icon: "bx bx-error-circle", bg: "bg-red-50 dark:bg-red-900/20", ic: "text-red-500", border: "border-red-100 dark:border-red-800" },
  ];

  return (
    <Fragment>
      <Pageheader currentpage="Performance" activepage="My Workspace" mainpage="Performance" />

      <div className="space-y-5">

        <AdminDateRangeBar description="Apply one shared date range across analytics cards, charts, and daily breakdown." />

        {/* ── Today KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(s => (
            <div key={s.label} className={`${s.bg} border ${s.border} rounded-[14px] p-4`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center ${s.ic}`}>
                  <i className={`${s.icon} text-lg`}></i>
                </div>
              </div>
              <p className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">{s.value}</p>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── Weekly trend chart ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-gray-800 dark:text-white">Weekly Cash Flow</h2>
              <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Cash-in vs Cash-out for {rangeMeta.label.toLowerCase()}</p>
            </div>
          </div>
          <ReactApexChart
            options={{ ...weeklyChartOptions, xaxis: { ...(weeklyChartOptions.xaxis ?? {}), categories: labels } }}
            series={weeklySeries}
            type="area"
            height={220}
          />
        </div>

        {/* ── Volume bar chart ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">Transaction Volume</h2>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Number of transactions for {rangeMeta.label.toLowerCase()}</p>
          </div>
          <ReactApexChart
            options={{ ...volBarOptions, xaxis: { ...(volBarOptions.xaxis ?? {}), categories: labels } }}
            series={volumeSeries}
            type="bar"
            height={200}
          />
        </div>

        {/* ── Weekly breakdown table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-700">
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">Daily Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Day", "Cash-In", "Cash-Out", "Transactions", "Net"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {view.map((point, i) => (
                  <tr key={point.date} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, 1, view.length || 1)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-700 dark:text-zinc-300">
                      {new Date(point.date).toLocaleDateString("en", { weekday: "short" })}
                    </td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{fmt(point.cashIn)}</td>
                    <td className="px-4 py-3 text-orange-600 font-medium">{fmt(point.cashOut)}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400">{point.txCount}</td>
                    <td className={`px-4 py-3 font-bold ${(point.cashIn - point.cashOut) >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {fmt(point.cashIn - point.cashOut)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Smart insights ── */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-3">Smart Insights</h2>
          <div className="space-y-3">
            {INSIGHTS.map((ins, i) => (
              <div key={i} className={`${ins.bg} border ${ins.border} rounded-[14px] p-5 flex items-start gap-4`}>
                <div className={`w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0 ${ins.color}`}>
                  <i className={`${ins.icon} text-xl`}></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-gray-800 dark:text-white">{ins.title}</p>
                  <p className="text-sm text-gray-600 dark:text-zinc-300 mt-1">{ins.body}</p>
                  {ins.cta && (
                    <Link
                      to={`${import.meta.env.BASE_URL}agent/${ins.cta.to}`}
                      className="inline-flex items-center gap-1.5 mt-3 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                    >
                      {ins.cta.label} <i className="bx bx-chevron-right text-sm leading-none"></i>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AgentAnalytics;
