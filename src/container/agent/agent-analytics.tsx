import { FC, Fragment, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { Link } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

const fmt = (n: number) => `RWF ${n.toLocaleString()}`;

// ─── Today stats ──────────────────────────────────────────────────────────────
const TODAY = [
  { label: "Cash-In Today",      value: fmt(45000), icon: "bx bx-trending-up",    bg: "bg-emerald-50 dark:bg-emerald-900/20", ic: "text-emerald-600", border: "border-emerald-100 dark:border-emerald-800", trend: "+12%", up: true  },
  { label: "Cash-Out Today",     value: fmt(28000), icon: "bx bx-trending-down",   bg: "bg-orange-50 dark:bg-orange-900/20",   ic: "text-orange-600",  border: "border-orange-100 dark:border-orange-800",   trend: "+3%",  up: true  },
  { label: "Total Transactions", value: "14",       icon: "bx bx-receipt",         bg: "bg-blue-50 dark:bg-blue-900/20",       ic: "text-blue-600",    border: "border-blue-100 dark:border-blue-800",       trend: "+5",   up: true  },
  { label: "Failed Transactions",value: "1",        icon: "bx bx-error-circle",    bg: "bg-red-50 dark:bg-red-900/20",         ic: "text-red-500",     border: "border-red-100 dark:border-red-800",         trend: "-2",   up: true  },
];

// ─── Weekly trend data ────────────────────────────────────────────────────────
const DAYS   = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CASH_IN  = [32000, 41000, 29000, 55000, 48000, 62000, 45000];
const CASH_OUT = [18000, 22000, 15000, 31000, 28000, 37000, 28000];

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

const weeklyChartSeries = [
  { name: "Cash-In",  data: CASH_IN  },
  { name: "Cash-Out", data: CASH_OUT },
];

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

const volBarSeries = [
  { name: "Transactions", data: [8, 11, 7, 15, 13, 18, 14] },
];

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

type Range = "today" | "week" | "month";

const AgentAnalytics: FC = () => {
  const [range, setRange] = useState<Range>("week");

  return (
    <Fragment>
      <Pageheader currentpage="Performance" activepage="My Workspace" mainpage="Performance" />

      <div className="space-y-5">

        {/* ── Range selector ── */}
        <div className="flex items-center gap-2">
          {(["today", "week", "month"] as Range[]).map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-1.5 rounded-xl text-sm font-semibold transition ${
                range === r
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"
              }`}
            >
              {r === "today" ? "Today" : r === "week" ? "This Week" : "This Month"}
            </button>
          ))}
        </div>

        {/* ── Today KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TODAY.map(s => (
            <div key={s.label} className={`${s.bg} border ${s.border} rounded-[14px] p-4`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center ${s.ic}`}>
                  <i className={`${s.icon} text-lg`}></i>
                </div>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${s.up ? "bg-green-100 text-green-600" : "bg-red-100 text-red-500"}`}>
                  {s.up ? "▲" : "▼"} {s.trend}
                </span>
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
              <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Cash-in vs Cash-out this week</p>
            </div>
          </div>
          <ReactApexChart
            options={weeklyChartOptions}
            series={weeklyChartSeries}
            type="area"
            height={220}
          />
        </div>

        {/* ── Volume bar chart ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-gray-800 dark:text-white">Transaction Volume</h2>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Number of transactions per day</p>
          </div>
          <ReactApexChart
            options={volBarOptions}
            series={volBarSeries}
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
                {DAYS.map((day, i) => (
                  <tr key={day} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, 1, DAYS.length || 1)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-700 dark:text-zinc-300">{day}</td>
                    <td className="px-4 py-3 text-emerald-600 font-medium">{fmt(CASH_IN[i])}</td>
                    <td className="px-4 py-3 text-orange-600 font-medium">{fmt(CASH_OUT[i])}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400">{volBarSeries[0].data[i]}</td>
                    <td className={`px-4 py-3 font-bold ${(CASH_IN[i] - CASH_OUT[i]) >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {fmt(CASH_IN[i] - CASH_OUT[i])}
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
