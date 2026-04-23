import { FC, Fragment, useEffect, useState, useCallback, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import jsPDF from "jspdf";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

interface Txn {
  id:            string;
  type:          "cash-in" | "cash-out";
  customerPhone: string;
  amount:        number;
  status:        "completed" | "pending" | "failed";
  createdAt:     string;
}

const DEMO: Txn[] = [
  { id:"TXN-0001", type:"cash-in",  customerPhone:"+250788001001", amount:15000, status:"completed", createdAt:"2026-04-22T09:15:00Z" },
  { id:"TXN-0002", type:"cash-out", customerPhone:"+250788001002", amount:8000,  status:"completed", createdAt:"2026-04-22T08:50:00Z" },
  { id:"TXN-0003", type:"cash-in",  customerPhone:"+250788001003", amount:5000,  status:"pending",   createdAt:"2026-04-22T08:10:00Z" },
  { id:"TXN-0004", type:"cash-out", customerPhone:"+250788001004", amount:12000, status:"failed",    createdAt:"2026-04-21T17:45:00Z" },
  { id:"TXN-0005", type:"cash-in",  customerPhone:"+250788001005", amount:20000, status:"completed", createdAt:"2026-04-21T15:30:00Z" },
  { id:"TXN-0006", type:"cash-out", customerPhone:"+250788001006", amount:7500,  status:"completed", createdAt:"2026-04-20T14:00:00Z" },
  { id:"TXN-0007", type:"cash-in",  customerPhone:"+250788001007", amount:30000, status:"completed", createdAt:"2026-04-20T11:20:00Z" },
  { id:"TXN-0008", type:"cash-in",  customerPhone:"+250788001008", amount:10000, status:"completed", createdAt:"2026-04-19T10:00:00Z" },
  { id:"TXN-0009", type:"cash-out", customerPhone:"+250788001009", amount:5000,  status:"failed",    createdAt:"2026-04-18T16:30:00Z" },
  { id:"TXN-0010", type:"cash-in",  customerPhone:"+250788001010", amount:50000, status:"completed", createdAt:"2026-04-18T09:00:00Z" },
];

const fmt        = (n: number)  => `RWF ${n.toLocaleString()}`;
const fmtDate    = (s: string)  => s ? new Date(s).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" }) : "—";
const fmtTime    = (s: string)  => s ? new Date(s).toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" }) : "";
const toYMD      = (s: string)  => s ? s.slice(0, 10) : "";

const STATUS_CLS: Record<string, string> = {
  completed: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  pending:   "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400",
  failed:    "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400",
};

const STATUS_LABEL: Record<string, string> = {
  completed: "Completed",
  pending:   "Pending",
  failed:    "Failed",
};

const TYPE_CLS: Record<string, string> = {
  "cash-in":  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
  "cash-out": "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400",
};

const TYPE_LABEL: Record<string, string> = {
  "cash-in":  "Customer Deposit",
  "cash-out": "Customer Withdrawal",
};

const AgentTransactions: FC = () => {
  const [txns,    setTxns]    = useState<Txn[]>([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");
  const [typeF,   setTypeF]   = useState<"all" | "cash-in" | "cash-out">("all");
  const [statusF, setStatusF] = useState<"all" | "completed" | "pending" | "failed">("all");
  const [dateFrom,setDateFrom]= useState("");
  const [dateTo,  setDateTo]  = useState("");
  const [exporting, setExporting] = useState(false);

  const fetchTxns = useCallback(async () => {
    setLoading(true);
    try {
      const raw   = localStorage.getItem("token");
      const token = raw ? JSON.parse(raw) : null;
      const res   = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || ""}/api/v1/agent/transactions`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok) throw new Error();
      const json = await res.json();
      setTxns((json.data ?? json).map((t: any) => ({
        id:            String(t.id ?? ""),
        type:          String(t.type ?? "cash-in") as "cash-in" | "cash-out",
        customerPhone: String(t.customerPhone ?? t.phone ?? "—"),
        amount:        Number(t.amount ?? 0),
        status:        String(t.status ?? "completed") as Txn["status"],
        createdAt:     String(t.createdAt ?? t.date ?? ""),
      })));
    } catch {
      setTxns(DEMO);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTxns(); }, [fetchTxns]);

  const visible = useMemo(() => txns.filter(t => {
    if (typeF   !== "all" && t.type   !== typeF)   return false;
    if (statusF !== "all" && t.status !== statusF) return false;
    if (search && !t.customerPhone.includes(search) && !t.id.toLowerCase().includes(search.toLowerCase())) return false;
    if (dateFrom && toYMD(t.createdAt) < dateFrom) return false;
    if (dateTo   && toYMD(t.createdAt) > dateTo)   return false;
    return true;
  }), [txns, typeF, statusF, search, dateFrom, dateTo]);

  const totalIn   = visible.filter(t => t.type === "cash-in"  && t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const totalOut  = visible.filter(t => t.type === "cash-out" && t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const failed    = visible.filter(t => t.status === "failed").length;

  const clearFilters = () => {
    setSearch(""); setTypeF("all"); setStatusF("all"); setDateFrom(""); setDateTo("");
  };

  const exportPDF = () => {
    setExporting(true);
    try {
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pageW  = doc.internal.pageSize.getWidth();
      const margin = 14;

      // ── Header ──────────────────────────────────────────────────────────
      doc.setFillColor(59, 130, 246);
      doc.rect(0, 0, pageW, 20, "F");
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      doc.text("Transaction History", margin, 13);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(80, 80, 80);
      const rangeText = dateFrom || dateTo ? `Period: ${dateFrom || "start"} → ${dateTo || "today"}` : "All dates";
      doc.text(rangeText, margin, 28);
      doc.text(`Exported: ${new Date().toLocaleString()}`, margin, 34);
      doc.text(`Records: ${visible.length}`, margin, 40);

      // ── Summary ──────────────────────────────────────────────────────────
      doc.setFont("helvetica", "bold");
      doc.setTextColor(34, 197, 94);
      doc.text(`Cash-In: ${fmt(totalIn)}`, margin, 50);
      doc.setTextColor(249, 115, 22);
      doc.text(`Cash-Out: ${fmt(totalOut)}`, margin + 70, 50);
      doc.setTextColor(239, 68, 68);
      doc.text(`Failed: ${failed}`, margin + 140, 50);
      doc.setTextColor(0, 0, 0);

      // ── Table ─────────────────────────────────────────────────────────────
      const cols   = [30, 45, 35, 55, 30, 20, 30];
      const heads  = ["Ref No.", "Type", "Amount (RWF)", "Customer Phone", "Date", "Time", "Status"];
      let y        = 58;
      const rowH   = 8;

      // Header row
      doc.setFillColor(59, 130, 246);
      doc.rect(margin, y, pageW - margin * 2, rowH, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      let x = margin + 2;
      heads.forEach((h, i) => { doc.text(h, x, y + 5.5); x += cols[i]; });

      y += rowH;

      // Data rows
      doc.setFont("helvetica", "normal");
      visible.slice(0, 200).forEach((t, idx) => {
        if (y > doc.internal.pageSize.getHeight() - 20) {
          doc.addPage();
          y = 14;
        }
        doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255);
        doc.rect(margin, y, pageW - margin * 2, rowH, "F");
        doc.setTextColor(50, 50, 50);
        x = margin + 2;
        const row = [
          t.id,
          TYPE_LABEL[t.type] ?? t.type,
          t.amount.toLocaleString(),
          t.customerPhone,
          fmtDate(t.createdAt),
          fmtTime(t.createdAt),
          STATUS_LABEL[t.status] ?? t.status,
        ];
        row.forEach((cell, i) => {
          const cellText = doc.splitTextToSize(String(cell), cols[i] - 3)[0] ?? "";
          doc.text(cellText, x, y + 5.5);
          x += cols[i];
        });
        // thin row border
        doc.setDrawColor(230, 230, 230);
        doc.line(margin, y + rowH, margin + (pageW - margin * 2), y + rowH);
        y += rowH;
      });

      doc.save(`transactions_${dateFrom || "all"}_${dateTo || "all"}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Fragment>
      <Pageheader currentpage="Activity" activepage="My Workspace" mainpage="Activity" />

      <div className="space-y-5">

        {/* ── KPIs ── */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Cash-In",  value: fmt(totalIn),   icon: "bx bx-trending-up",   bg: "bg-emerald-50 dark:bg-emerald-900/20", ic: "text-emerald-600", border: "border-emerald-100 dark:border-emerald-800" },
            { label: "Total Cash-Out", value: fmt(totalOut),  icon: "bx bx-trending-down",  bg: "bg-orange-50 dark:bg-orange-900/20",   ic: "text-orange-600",  border: "border-orange-100 dark:border-orange-800"   },
            { label: "Failed",         value: failed,          icon: "bx bx-error-circle",   bg: "bg-red-50 dark:bg-red-900/20",         ic: "text-red-500",     border: "border-red-100 dark:border-red-800"         },
          ].map(k => (
            <div key={k.label} className={`${k.bg} border ${k.border} rounded-[14px] p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0 ${k.ic}`}>
                <i className={`${k.icon} text-lg`}></i>
              </div>
              <div>
                <p className="text-lg font-extrabold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Filters ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                placeholder="Search by phone or reference…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {/* Type */}
            <select
              value={typeF}
              onChange={e => setTypeF(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none"
            >
              <option value="all">All types</option>
              <option value="cash-in">Deposits</option>
              <option value="cash-out">Withdrawals</option>
            </select>
            {/* Status */}
            <select
              value={statusF}
              onChange={e => setStatusF(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none"
            >
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {/* Date range + actions */}
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1">
                <label className="absolute left-3 top-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  className="w-full pt-5 pb-2 px-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                />
              </div>
              <span className="text-gray-400 flex-shrink-0">—</span>
              <div className="relative flex-1">
                <label className="absolute left-3 top-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                  className="w-full pt-5 pb-2 px-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={clearFilters}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition flex items-center gap-1.5"
              >
                <i className="bx bx-x text-base"></i> Clear
              </button>
              <button
                onClick={fetchTxns}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-300 text-sm font-medium transition flex items-center gap-1.5"
              >
                <i className="bx bx-refresh text-base"></i> Refresh
              </button>
              <button
                onClick={exportPDF}
                disabled={exporting || visible.length === 0}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {exporting
                  ? <><i className="bx bx-loader-alt animate-spin text-base"></i> Exporting…</>
                  : <><i className="bx bx-download text-base"></i> Export PDF</>
                }
              </button>
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400 dark:text-zinc-500">
              <i className="bx bx-list-ul text-5xl mb-3"></i>
              <p className="text-sm font-medium">No records match your filters</p>
              <button onClick={clearFilters} className="mt-3 text-sm text-blue-600 dark:text-blue-400 hover:underline">
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700 flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-zinc-400 font-medium">{visible.length} records</span>
                <span className="text-xs text-gray-400 dark:text-zinc-500">Showing {Math.min(visible.length, 100)} of {visible.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-zinc-700">
                      <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                      {["Ref No.", "Type", "Amount", "Customer", "Date", "Time", "Status"].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                    {visible.slice(0, 100).map((t, index) => (
                      <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, Math.min(visible.length, 100) || 1)}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-400 dark:text-zinc-500 whitespace-nowrap">{t.id}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_CLS[t.type] ?? ""}`}>
                            {TYPE_LABEL[t.type] ?? t.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          <span className={t.type === "cash-in" ? "text-emerald-600" : "text-orange-600"}>
                            {t.type === "cash-in" ? "+" : "-"}{fmt(t.amount)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 whitespace-nowrap">{t.customerPhone}</td>
                        <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 text-xs whitespace-nowrap">{fmtDate(t.createdAt)}</td>
                        <td className="px-4 py-3 text-gray-400 dark:text-zinc-500 text-xs whitespace-nowrap">{fmtTime(t.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_CLS[t.status] ?? ""}`}>
                            {STATUS_LABEL[t.status] ?? t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

      </div>
    </Fragment>
  );
};

export default AgentTransactions;
