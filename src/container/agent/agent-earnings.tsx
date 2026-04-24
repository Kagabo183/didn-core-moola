import { FC, Fragment, useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import TablePagination from "../../components/common/table-pagination";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "../../container/admin/admin-date-range";

const fmt     = (n: number) => `RWF ${n.toLocaleString()}`;
const fmtDate = (s: string) => s;

interface CommissionRow {
  id:        string;
  date:      string;
  type:      "cash-in" | "cash-out";
  txnAmount: number;
  rate:      number;
  earned:    number;
  status:    "paid" | "pending";
}

const DEMO_COMMISSIONS: CommissionRow[] = [
  { id:"TXN-9A2F", date:"Apr 22, 2026", type:"cash-in",  txnAmount:15000, rate:0.5, earned:75,   status:"pending" },
  { id:"TXN-8B1C", date:"Apr 22, 2026", type:"cash-out", txnAmount:8000,  rate:0.8, earned:64,   status:"pending" },
  { id:"TXN-7D3E", date:"Apr 21, 2026", type:"cash-in",  txnAmount:20000, rate:0.5, earned:100,  status:"paid"    },
  { id:"TXN-6E4D", date:"Apr 21, 2026", type:"cash-out", txnAmount:12000, rate:0.8, earned:96,   status:"paid"    },
  { id:"TXN-5F5A", date:"Apr 20, 2026", type:"cash-in",  txnAmount:45000, rate:0.5, earned:225,  status:"paid"    },
  { id:"TXN-4G6B", date:"Apr 20, 2026", type:"cash-out", txnAmount:30000, rate:0.8, earned:240,  status:"paid"    },
  { id:"TXN-3H7C", date:"Apr 19, 2026", type:"cash-in",  txnAmount:10000, rate:0.5, earned:50,   status:"paid"    },
  { id:"TXN-2I8D", date:"Apr 18, 2026", type:"cash-out", txnAmount:25000, rate:0.8, earned:200,  status:"paid"    },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const earningsChartOptions: ApexCharts.ApexOptions = {
  chart: { type: "bar", toolbar: { show: false } },
  plotOptions: { bar: { borderRadius: 6, columnWidth: "55%", distributed: true } },
  dataLabels: { enabled: false },
  xaxis: { categories: DAYS, labels: { style: { fontSize: "11px", colors: Array(7).fill("#9CA3AF") } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { formatter: (v) => `${v}`, style: { fontSize: "11px", colors: ["#9CA3AF"] } } },
  grid: { strokeDashArray: 4, borderColor: "#F3F4F6" },
  colors: ["#6366F1","#6366F1","#6366F1","#6366F1","#6366F1","#10B981","#6366F1"],
  legend: { show: false },
  tooltip: { y: { formatter: (v) => fmt(v) } },
};

type Range = "week" | "month" | "all";

const PAGE_SIZE = 10;

const AgentEarnings: FC = () => {
  const [range, setRange]               = useState<Range>("week");
  const { selectedRange }               = useAdminDateRange();
  const [typeFilter,   setTypeFilter]   = useState<"all" | "cash-in" | "cash-out">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending">("all");
  const [search,       setSearch]       = useState("");
  const [page,         setPage]         = useState(1);

  const rangeFiltered = filterByAdminRange(DEMO_COMMISSIONS, selectedRange, c => new Date(c.date).toISOString());
  const filtered = rangeFiltered.filter(c => {
    const matchType   = typeFilter === "all" || c.type === typeFilter;
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    const matchSearch = search === "" || c.id.toLowerCase().includes(search.toLowerCase());
    return matchType && matchStatus && matchSearch;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalEarned   = rangeFiltered.filter(c => c.status === "paid").reduce((s, c) => s + c.earned, 0);
  const pendingPayout = rangeFiltered.filter(c => c.status === "pending").reduce((s, c) => s + c.earned, 0);
  const rangeTotal    = rangeFiltered.reduce((s, c) => s + c.earned, 0);

  const chartRows = useMemo(() => {
    const grouped = new Map<string, number>();
    rangeFiltered.forEach((commission) => {
      const key = new Date(commission.date).toDateString();
      grouped.set(key, (grouped.get(key) ?? 0) + commission.earned);
    });

    return Array.from(grouped.entries())
      .map(([dateLabel, earned]) => ({
        date: new Date(dateLabel),
        earned,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(-7);
  }, [rangeFiltered]);

  const chartCategories = chartRows.map((row) => row.date.toLocaleDateString("en", { weekday: "short" }));
  const chartData = chartRows.map((row) => row.earned);
  const earningsSeries = [{ name: "Earnings", data: chartData }];
  const bestDay = chartRows.length > 0
    ? chartRows.reduce((max, row) => (row.earned > max.earned ? row : max), chartRows[0])
    : null;

  return (
    <Fragment>
      <Pageheader currentpage="Earnings" activepage="My Workspace" mainpage="Earnings" />

      <div className="space-y-5">

  {/* ── Date Range Filter ── */}
  <AdminDateRangeBar description="Filter your earnings and commission breakdown by date range." />

  {/* ── Summary cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Earned (Selected Range)", value: fmt(rangeTotal),    icon: "bx bx-wallet",         bg: "bg-indigo-50 dark:bg-indigo-900/20",  ic: "text-indigo-600", border: "border-indigo-100 dark:border-indigo-800" },
            { label: "Pending Payout",            value: fmt(pendingPayout), icon: "bx bx-time-five",      bg: "bg-amber-50 dark:bg-amber-900/20",    ic: "text-amber-600",  border: "border-amber-100 dark:border-amber-800"   },
            { label: "Paid (Selected Range)",     value: fmt(totalEarned),   icon: "bx bx-check-circle",   bg: "bg-green-50 dark:bg-green-900/20",    ic: "text-green-600",  border: "border-green-100 dark:border-green-800"   },
          ].map(s => (
            <div key={s.label} className={`${s.bg} border ${s.border} rounded-[14px] p-5`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center ${s.ic}`}>
                  <i className={`${s.icon} text-xl`}></i>
                </div>
              </div>
              <p className="text-2xl font-extrabold text-gray-900 dark:text-white leading-tight">{s.value}</p>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── Chart + best day ── */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">

          <div className="lg:col-span-3 bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">Weekly Earnings</h2>
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Daily commission earned in the selected date range</p>
              </div>
              <div className="flex gap-1.5">
                {(["week","month","all"] as Range[]).map(r => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      range === r ? "bg-indigo-600 text-white" : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 hover:bg-gray-200"
                    }`}
                  >
                    {r === "week" ? "Week" : r === "month" ? "Month" : "All"}
                  </button>
                ))}
              </div>
            </div>
            <ReactApexChart
              options={{
                ...earningsChartOptions,
                xaxis: {
                  ...(earningsChartOptions.xaxis ?? {}),
                  categories: chartCategories.length > 0 ? chartCategories : DAYS,
                },
              }}
              series={earningsSeries}
              type="bar"
              height={200}
            />
          </div>

          <div className="space-y-4">
            <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-[14px] p-5 text-center">
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">Best Day</p>
              <p className="text-4xl font-extrabold text-indigo-700 dark:text-indigo-300">{bestDay ? bestDay.date.toLocaleDateString("en", { weekday: "short" }) : "-"}</p>
              <p className="text-sm text-indigo-500 dark:text-indigo-400 mt-1">{bestDay ? fmt(bestDay.earned) : fmt(0)} earned</p>
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-700 rounded-[14px] p-5">
              <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-3">Commission Rates</p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Customer Deposit</span>
                  <span className="font-semibold text-gray-800 dark:text-white">0.5%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Customer Withdrawal</span>
                  <span className="font-semibold text-gray-800 dark:text-white">0.8%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Commission detail table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-700 flex items-center justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-800 dark:text-white">Commission Breakdown</h2>
              <span className="text-xs text-gray-400">Per transaction</span>
            </div>
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="flex gap-1.5 flex-wrap">
                {(["all", "cash-in", "cash-out"] as ("all" | "cash-in" | "cash-out")[]).map(t => (
                  <button
                    key={t}
                    onClick={() => { setTypeFilter(t); setPage(1); }}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition capitalize ${
                      typeFilter === t ? "bg-indigo-600 text-white" : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 hover:bg-gray-200"
                    }`}
                  >
                    {t === "all" ? "All Types" : t === "cash-in" ? "Deposit" : "Withdrawal"}
                  </button>
                ))}
                <span className="text-gray-300 dark:text-zinc-600 self-center">|</span>
                {(["all", "paid", "pending"] as ("all" | "paid" | "pending")[]).map(s => (
                  <button
                    key={s}
                    onClick={() => { setStatusFilter(s); setPage(1); }}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition capitalize ${
                      statusFilter === s ? "bg-indigo-600 text-white" : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 hover:bg-gray-200"
                    }`}
                  >
                    {s === "all" ? "All Status" : s}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Search transaction ID…"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="border border-gray-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs w-44 focus:ring-2 focus:ring-indigo-400 focus:outline-none bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-200"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Date", "Transaction", "Type", "Amount", "Rate", "Earned", "Status"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {paged.length === 0 ? (
                  <tr><td colSpan={8}><div className="text-center py-12 text-gray-400"><i className="bx bx-inbox text-4xl mb-2 block"></i><p className="text-sm">No records found</p></div></td></tr>
                ) : paged.map((c, index) => (
                  <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safePage, PAGE_SIZE)}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 whitespace-nowrap text-xs">{fmtDate(c.date)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400 whitespace-nowrap">{c.id}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        c.type === "cash-in"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-orange-100 text-orange-700"
                      }`}>
                        {c.type === "cash-in" ? "Deposit" : "Withdrawal"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-800 dark:text-white whitespace-nowrap">{fmt(c.txnAmount)}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 whitespace-nowrap">{c.rate}%</td>
                    <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">{fmt(c.earned)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        c.status === "paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {c.status === "paid" ? "Paid" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 dark:bg-zinc-800 border-t border-gray-100 dark:border-zinc-700">
                  <td colSpan={6} className="px-4 py-3 text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">Total (this period)</td>
                  <td className="px-4 py-3 font-extrabold text-indigo-700 dark:text-indigo-300">
                    {fmt(filtered.reduce((s, c) => s + c.earned, 0))}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <TablePagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            itemLabel="transactions"
          />
        </div>

        {/* ── Payout info ── */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800 rounded-[14px] p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center flex-shrink-0">
            <i className="bx bx-calendar text-indigo-600 text-xl"></i>
          </div>
          <div>
            <p className="text-sm font-bold text-indigo-800 dark:text-indigo-300">Payout Schedule</p>
            <p className="text-sm text-indigo-700 dark:text-indigo-400 mt-1">
              Earnings are calculated daily and paid out every <strong>Monday</strong> directly to your mobile money account.
              Pending commissions become confirmed within 24 hours of the transaction.
            </p>
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AgentEarnings;
