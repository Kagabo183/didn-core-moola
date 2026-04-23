/**
 * REPORTS
 *
 * Summary report page for master_agent (and admin with their own version).
 * Pulls from:
 *   GET /api/v1/agent/transactions  — transaction history
 *   GET /api/v1/agent/float/balance — current float
 *
 * Falls back to demo data if API is unavailable.
 */
import { FC, Fragment, useEffect, useState, useCallback } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Txn {
  id:            string;
  type:          "cash-in" | "cash-out" | "distribution" | string;
  customerPhone: string;
  amount:        number;
  status:        "completed" | "pending" | "failed" | string;
  createdAt:     string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtRWF = (n: number) => `RWF ${n.toLocaleString()}`;

const DEMO_TXNS: Txn[] = [
  { id:"TXN-0001", type:"cash-in",      customerPhone:"+250788001001", amount:15000, status:"completed", createdAt:"2026-04-22T09:15:00Z" },
  { id:"TXN-0002", type:"cash-out",     customerPhone:"+250788001002", amount:8000,  status:"completed", createdAt:"2026-04-22T08:50:00Z" },
  { id:"TXN-0003", type:"distribution", customerPhone:"AGT-1002",      amount:25000, status:"completed", createdAt:"2026-04-22T08:20:00Z" },
  { id:"TXN-0004", type:"cash-in",      customerPhone:"+250788001003", amount:20000, status:"completed", createdAt:"2026-04-21T17:10:00Z" },
  { id:"TXN-0005", type:"cash-out",     customerPhone:"+250788001004", amount:12000, status:"failed",    createdAt:"2026-04-21T15:45:00Z" },
  { id:"TXN-0006", type:"cash-in",      customerPhone:"+250788001005", amount:5000,  status:"completed", createdAt:"2026-04-21T14:30:00Z" },
  { id:"TXN-0007", type:"cash-out",     customerPhone:"+250788001006", amount:30000, status:"completed", createdAt:"2026-04-21T11:00:00Z" },
  { id:"TXN-0008", type:"distribution", customerPhone:"AGT-1003",      amount:10000, status:"completed", createdAt:"2026-04-20T10:00:00Z" },
];

const TYPE_BADGE: Record<string, string> = {
  "cash-in":      "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  "cash-out":     "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
  "distribution": "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400",
};

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  pending:   "bg-yellow-100 text-yellow-700",
  failed:    "bg-red-100 text-red-700",
};

// ─── Simple bar chart (CSS-only) ─────────────────────────────────────────────
const BarChart: FC<{ data: { label: string; cashIn: number; cashOut: number }[] }> = ({ data }) => {
  const maxVal = Math.max(...data.flatMap(d => [d.cashIn, d.cashOut]), 1);
  return (
    <div className="flex items-end gap-3 h-32 px-2">
      {data.map(d => (
        <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
          <div className="flex items-end gap-0.5 h-24 w-full justify-center">
            <div
              className="w-1/3 bg-green-400 rounded-t transition-all"
              style={{ height: `${(d.cashIn / maxVal) * 100}%` }}
              title={`Cash In: ${fmtRWF(d.cashIn)}`}
            />
            <div
              className="w-1/3 bg-red-400 rounded-t transition-all"
              style={{ height: `${(d.cashOut / maxVal) * 100}%` }}
              title={`Cash Out: ${fmtRWF(d.cashOut)}`}
            />
          </div>
          <span className="text-[10px] text-gray-400 dark:text-zinc-500 leading-none">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────
const Reports: FC = () => {
  const { user } = useAuth();
  const [txns,    setTxns]   = useState<Txn[]>([]);
  const [loading, setLoading]= useState(true);
  const [balance, setBalance]= useState<number>(0);
  const [period,  setPeriod] = useState<"today" | "week" | "month">("week");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const raw   = localStorage.getItem("token");
      const token = raw ? JSON.parse(raw) : null;
      const headers = { Authorization: `Bearer ${token}` };
      const base  = import.meta.env.VITE_API_BASE_URL || "";

      const [txnRes, balRes] = await Promise.allSettled([
        fetch(`${base}/api/v1/agent/transactions`, { headers }),
        fetch(`${base}/api/v1/agent/float/balance`, { headers }),
      ]);

      if (txnRes.status === "fulfilled" && txnRes.value.ok) {
        const json = await txnRes.value.json();
        setTxns((json.data ?? json).map((t: any) => ({
          id:            String(t.id ?? ""),
          type:          String(t.type ?? ""),
          customerPhone: String(t.customerPhone ?? t.phone ?? "—"),
          amount:        Number(t.amount ?? 0),
          status:        String(t.status ?? "completed"),
          createdAt:     String(t.createdAt ?? t.date ?? ""),
        })));
      } else {
        setTxns(DEMO_TXNS);
      }

      if (balRes.status === "fulfilled" && balRes.value.ok) {
        const json = await balRes.value.json();
        setBalance(Number(json.data?.balance ?? json.balance ?? 0));
      } else {
        setBalance(89500);
      }
    } catch {
      setTxns(DEMO_TXNS);
      setBalance(89500);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Filter by period ────────────────────────────────────────────────────
  const now    = new Date();
  const cutoff = new Date(
    period === "today" ? now.toDateString() :
    period === "week"  ? new Date(now.getTime() - 7  * 86400000).toISOString() :
                         new Date(now.getTime() - 30 * 86400000).toISOString(),
  );

  const filtered = txns.filter(t => {
    if (!t.createdAt) return true;
    return new Date(t.createdAt) >= cutoff;
  });

  // ── KPIs ────────────────────────────────────────────────────────────────
  const totalCashIn   = filtered.filter(t => t.type === "cash-in"  && t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const totalCashOut  = filtered.filter(t => t.type === "cash-out" && t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const totalDist     = filtered.filter(t => t.type === "distribution").reduce((s, t) => s + t.amount, 0);
  const failCount     = filtered.filter(t => t.status === "failed").length;
  const successRate   = filtered.length > 0
    ? Math.round((filtered.filter(t => t.status === "completed").length / filtered.length) * 100)
    : 100;

  // ── Daily chart data (last 7 days) ──────────────────────────────────────
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d    = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().slice(0, 10);
    const label   = d.toLocaleDateString("en-US", { weekday: "short" });
    return {
      label,
      cashIn:  txns.filter(t => t.type === "cash-in"  && t.createdAt?.startsWith(dateStr) && t.status === "completed").reduce((s, t) => s + t.amount, 0),
      cashOut: txns.filter(t => t.type === "cash-out" && t.createdAt?.startsWith(dateStr) && t.status === "completed").reduce((s, t) => s + t.amount, 0),
    };
  });

  return (
    <Fragment>
      <Pageheader currentpage="Reports" activepage="Agent Network" mainpage="Reports" />

      <div className="p-4 md:p-6 space-y-6">

        {/* ── Period selector ── */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white">
            {user?.role === "admin" ? "System Reports" : "Performance Summary"}
          </h2>
          <div className="flex gap-1 bg-gray-100 dark:bg-zinc-800 rounded-xl p-1">
            {(["today","week","month"] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition ${
                  period === p ? "bg-white dark:bg-zinc-700 text-blue-600 shadow-sm" : "text-gray-500 dark:text-zinc-400 hover:text-gray-700"
                }`}
              >
                {p === "today" ? "Today" : p === "week" ? "7 Days" : "30 Days"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            {/* ── KPIs ── */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label:"Float Balance",   value: fmtRWF(balance),     icon:"bx bx-wallet-alt",        bg:"bg-blue-50 dark:bg-blue-500/10",    ic:"text-blue-600" },
                { label:"Total Cash In",   value: fmtRWF(totalCashIn), icon:"bx bx-log-in-circle",     bg:"bg-green-50 dark:bg-green-500/10",  ic:"text-green-600" },
                { label:"Total Cash Out",  value: fmtRWF(totalCashOut),icon:"bx bx-log-out-circle",    bg:"bg-red-50 dark:bg-red-500/10",      ic:"text-red-600" },
                { label:"Float Distributed",value: fmtRWF(totalDist), icon:"bx bx-transfer",           bg:"bg-purple-50 dark:bg-purple-500/10",ic:"text-purple-600" },
                { label:"Success Rate",    value: `${successRate}%`,   icon:"bx bx-check-shield",      bg:"bg-emerald-50 dark:bg-emerald-500/10",ic:"text-emerald-600" },
              ].map(k => (
                <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
                  <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-2 ${k.ic}`}>
                    <i className={`${k.icon} text-lg`}></i>
                  </div>
                  <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                  <p className="text-xs text-gray-500 dark:text-white/50 mt-0.5">{k.label}</p>
                </div>
              ))}
            </div>

            {/* ── Failed alert ── */}
            {failCount > 0 && (
              <div className="flex items-center gap-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl px-4 py-3">
                <i className="bx bx-error-circle text-red-500 text-xl flex-shrink-0"></i>
                <p className="text-sm text-red-700 dark:text-red-400">
                  <span className="font-semibold">{failCount} failed transaction{failCount > 1 ? "s" : ""}</span> in this period. Check the table below.
                </p>
              </div>
            )}

            {/* ── Chart + table ── */}
            <div className="grid md:grid-cols-2 gap-6">

              {/* Volume chart */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Daily Volume (7 days)</h3>
                  <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-zinc-400">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-400 inline-block"></span>Cash In</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block"></span>Cash Out</span>
                  </div>
                </div>
                <BarChart data={chartData} />
              </div>

              {/* Breakdown */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Type Breakdown</h3>
                <div className="space-y-3">
                  {[
                    { label:"Cash In",        count: filtered.filter(t => t.type === "cash-in").length,       amount: totalCashIn,  color: "bg-green-500" },
                    { label:"Cash Out",       count: filtered.filter(t => t.type === "cash-out").length,      amount: totalCashOut, color: "bg-red-500" },
                    { label:"Distribution",   count: filtered.filter(t => t.type === "distribution").length,  amount: totalDist,    color: "bg-blue-500" },
                  ].map(row => {
                    const pct = filtered.length > 0 ? Math.round((row.count / filtered.length) * 100) : 0;
                    return (
                      <div key={row.label}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-600 dark:text-zinc-400">{row.label} ({row.count})</span>
                          <span className="font-medium text-gray-800 dark:text-white">{fmtRWF(row.amount)}</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                          <div className={`h-full ${row.color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Transaction log ── */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-700 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Transaction Log</h3>
                <span className="text-xs text-gray-400">{filtered.length} records</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700">
                      <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                      {["Ref","Type","Amount","Counterparty","Date","Status"].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                    {filtered.slice(0, 50).map((t, index) => (
                      <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, Math.min(filtered.length, 50) || 1)}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-zinc-400 whitespace-nowrap">{t.id}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_BADGE[t.type] ?? "bg-gray-100 text-gray-600"}`}>
                            {t.type.replace("-", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white whitespace-nowrap">{fmtRWF(t.amount)}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 whitespace-nowrap">{t.customerPhone}</td>
                        <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 text-xs whitespace-nowrap">
                          {t.createdAt ? new Date(t.createdAt).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_BADGE[t.status] ?? ""}`}>{t.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Fragment>
  );
};

export default Reports;
