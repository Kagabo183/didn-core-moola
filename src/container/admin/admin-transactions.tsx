/**
 * TRANSACTION LEDGER
 * Full system-wide transaction log for Super Admin and Finance.
 *
 * Shows every money movement with:
 *   - Who initiated (Actor + Role)
 *   - From whom → To whom
 *   - Type, Amount, Status, Date, Reference
 *
 * Filters: date range, actor role, tx type, status, territory, amount range
 */
import { FC, Fragment, useMemo, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF, fmtK, DemoTransaction } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";

// ─── Labels & derivations ─────────────────────────────────────────────────────

const TX_LABEL: Record<string, string> = {
  cash_in:            "Cash In",
  cash_out:           "Cash Out",
  float_purchase:     "Float Purchase",
  float_loan:         "Float Loan",
  float_distribution: "Float Distribution",
};

const TX_COLOR: Record<string, string> = {
  cash_in:            "bg-green-100 text-green-700 dark:bg-green-500/20",
  cash_out:           "bg-red-100 text-red-700 dark:bg-red-500/20",
  float_purchase:     "bg-blue-100 text-blue-700 dark:bg-blue-500/20",
  float_loan:         "bg-orange-100 text-orange-700 dark:bg-orange-500/20",
  float_distribution: "bg-purple-100 text-purple-700 dark:bg-purple-500/20",
};

const STATUS_COLOR: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  pending:   "bg-yellow-100 text-yellow-700",
  failed:    "bg-red-100 text-red-700",
};

const ROLE_BADGE: Record<string, string> = {
  "Agent":                "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  "Finance":              "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  "Sector Champion":      "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  "Territory Coordinator":"bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
};

const getActorRole = (tx: DemoTransaction): string =>
  tx.actorRole ?? (
    tx.type === "float_loan" ? "Finance" :
    tx.type === "float_distribution" ? "Finance" : "Agent"
  );

/** From whom did the money originate */
const getFrom = (tx: DemoTransaction): string => {
  switch (tx.type) {
    case "cash_in":            return "Customer";
    case "cash_out":           return tx.agentName;
    case "float_purchase":     return tx.agentName;
    case "float_loan":         return "DDIN Finance";
    case "float_distribution": {
      if (tx.description?.includes("received from")) {
        const m = tx.description.match(/received from (.+)/);
        return m ? m[1] : "Distributor";
      }
      return tx.agentName;
    }
    default: return tx.agentName;
  }
};

/** To whom did the money go */
const getTo = (tx: DemoTransaction): string => {
  switch (tx.type) {
    case "cash_in":            return tx.agentName;
    case "cash_out":           return "Customer";
    case "float_purchase":     return "DDIN Float Pool";
    case "float_loan":         return tx.agentName;
    case "float_distribution": {
      if (tx.description?.includes("sent to")) {
        const m = tx.description.match(/sent to (.+)/);
        return m ? m[1] : "Agent";
      }
      if (tx.description?.includes("received from")) return tx.agentName;
      return "Agent";
    }
    default: return "—";
  }
};

// ─── Mini KPI Card ────────────────────────────────────────────────────────────

const KPI: FC<{ label: string; value: string; sub?: string; icon: string; color: string; bg: string }> = ({ label, value, sub, icon, color, bg }) => (
  <div className={`${bg} rounded-xl p-4 flex items-center gap-3`}>
    <div className="w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0">
      <i className={`${icon} text-xl ${color}`}></i>
    </div>
    <div>
      <p className={`text-xl font-bold leading-tight ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 dark:text-white/50 mt-0.5">{label}</p>
      {sub && <p className={`text-xs mt-0.5 opacity-70 ${color}`}>{sub}</p>}
    </div>
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const PAGE_SIZE = 25;

const AdminTransactions: FC = () => {
  const { user } = useAuth();
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();

  // ── Filters ─────────────────────────────────────────────────────────────
  const [search,          setSearch]          = useState("");
  const [filterStatus,    setFilterStatus]    = useState("all");
  const [filterType,      setFilterType]      = useState("all");
  const [filterTerritory, setFilterTerritory] = useState("all");
  const [filterActorRole, setFilterActorRole] = useState("all");
  const [dateFrom,        setDateFrom]        = useState("");
  const [dateTo,          setDateTo]          = useState("");
  const [amtMin,          setAmtMin]          = useState("");
  const [amtMax,          setAmtMax]          = useState("");
  const [page,            setPage]            = useState(1);
  const rangeTransactions = useMemo(
    () => filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date),
    [selectedRange, state.transactions],
  );

  // ── Apply all filters ────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    setPage(1);
    return rangeTransactions.filter(t => {
      if (filterStatus    !== "all" && t.status      !== filterStatus)    return false;
      if (filterType      !== "all" && t.type        !== filterType)      return false;
      if (filterTerritory !== "all" && t.territoryId !== filterTerritory) return false;
      if (filterActorRole !== "all" && getActorRole(t) !== filterActorRole) return false;
      if (dateFrom && new Date(t.date) < new Date(dateFrom))              return false;
      if (dateTo   && new Date(t.date) > new Date(dateTo + "T23:59:59")) return false;
      const min = parseFloat(amtMin); if (!isNaN(min) && t.amount < min) return false;
      const max = parseFloat(amtMax); if (!isNaN(max) && t.amount > max) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!t.agentName.toLowerCase().includes(q) &&
            !t.id.toLowerCase().includes(q) &&
            !getFrom(t).toLowerCase().includes(q) &&
            !getTo(t).toLowerCase().includes(q) &&
            !(t.description ?? "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeTransactions, filterStatus, filterType, filterTerritory, filterActorRole, dateFrom, dateTo, amtMin, amtMax, search]);

  // ── Pagination ───────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged      = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── Summary KPIs ─────────────────────────────────────────────────────────
  const completed    = filtered.filter(t => t.status === "completed");
  const failed       = filtered.filter(t => t.status === "failed");
  const pending      = filtered.filter(t => t.status === "pending");
  const totalVol     = completed.reduce((s, t) => s + t.amount, 0);
  const successRate  = filtered.length ? Math.round((completed.length / filtered.length) * 100) : 0;

  // ── Opening/Closing balance (network float snapshot) ────────────────────
  const networkFloat = state.agents.reduce((s, a) => s + a.floatBalance, 0);

  // ── Clear filters ────────────────────────────────────────────────────────
  const clearFilters = () => {
    setSearch(""); setFilterStatus("all"); setFilterType("all");
    setFilterTerritory("all"); setFilterActorRole("all");
    setDateFrom(""); setDateTo(""); setAmtMin(""); setAmtMax("");
  };
  const hasFilters = search || filterStatus !== "all" || filterType !== "all" ||
    filterTerritory !== "all" || filterActorRole !== "all" || dateFrom || dateTo || amtMin || amtMax;

  // ── Export PDF ───────────────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const pw  = doc.internal.pageSize.getWidth();
    const now = new Date().toLocaleString();

    // Header band
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pw, 38, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16); doc.setFont("helvetica", "bold");
    doc.text("MoolaCore — Transaction Ledger", 14, 14);
    doc.setFontSize(9); doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${now}  |  By: ${user?.name ?? "—"} (${(user?.role ?? "").replace(/_/g, " ")})`, 14, 24);
    const fltParts: string[] = [];
    if (filterStatus !== "all")    fltParts.push(`Status: ${filterStatus}`);
    if (filterType   !== "all")    fltParts.push(`Type: ${TX_LABEL[filterType] ?? filterType}`);
    if (filterTerritory !== "all") fltParts.push(`Territory: ${state.territories.find(t=>t.id===filterTerritory)?.name}`);
    if (filterActorRole !== "all") fltParts.push(`Actor Role: ${filterActorRole}`);
    if (dateFrom) fltParts.push(`From: ${dateFrom}`);
    if (dateTo)   fltParts.push(`To: ${dateTo}`);
    doc.text(`Filters: ${fltParts.length ? fltParts.join(" | ") : "None"}  |  Records: ${filtered.length}`, 14, 32);

    doc.setTextColor(30, 30, 30);
    let y = 48;

    // Financial summary box
    doc.setFillColor(240, 245, 255);
    doc.rect(14, y - 3, pw - 28, 30, "F");
    doc.setFontSize(9); doc.setFont("helvetica", "bold");
    doc.text("Financial Summary", 18, y + 3);
    doc.setFont("helvetica", "normal");
    doc.text(`Total Volume (Completed): ${fmtRWF(totalVol)}`, 18, y + 11);
    doc.text(`Completed: ${completed.length}  |  Failed: ${failed.length}  |  Pending: ${pending.length}  |  Success Rate: ${successRate}%`, 18, y + 19);
    doc.text(`Network Float Balance: ${fmtRWF(networkFloat)}`, 130, y + 11);
    doc.text(`Total Records: ${filtered.length}`, 130, y + 19);
    y += 36;

    // Table header
    doc.setFillColor(99, 102, 241);
    doc.setTextColor(255, 255, 255);
    doc.rect(14, y, pw - 28, 8, "F");
    doc.setFontSize(7); doc.setFont("helvetica", "bold");
    const cols = [
      [14,   "#"],     [22,  "Reference"],   [55,  "Date"],
      [90,  "Actor"],  [130, "Actor Role"],  [160, "From"],
      [195, "To"],     [228, "Type"],        [255, "Amount"],
      [278, "Status"],
    ];
    cols.forEach(([x, label]) => doc.text(String(label), Number(x), y + 5.5));
    y += 10;

    doc.setTextColor(30, 30, 30); doc.setFont("helvetica", "normal");
    filtered.slice(0, 500).forEach((tx, i) => {
      if (y > 188) { doc.addPage(); y = 14; }
      if (i % 2 === 0) { doc.setFillColor(248, 250, 252); doc.rect(14, y - 1, pw - 28, 7, "F"); }
      const dateStr = new Date(tx.date).toLocaleDateString("en", { month: "short", day: "numeric", year: "2-digit" });
      doc.text(String(i + 1),                   14,  y + 4.5);
      doc.text(tx.id.substring(0, 12),          22,  y + 4.5);
      doc.text(dateStr,                          55,  y + 4.5);
      doc.text(tx.agentName.substring(0, 20),   90,  y + 4.5);
      doc.text(getActorRole(tx),                 130, y + 4.5);
      doc.text(getFrom(tx).substring(0, 18),    160, y + 4.5);
      doc.text(getTo(tx).substring(0, 18),      195, y + 4.5);
      doc.text((TX_LABEL[tx.type] ?? tx.type).substring(0, 14), 228, y + 4.5);
      doc.text(fmtRWF(tx.amount),               255, y + 4.5);
      doc.text(tx.status,                        278, y + 4.5);
      y += 7;
    });

    doc.save(`transaction-ledger-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // ── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    const txRows = filtered.map((tx, i) => ({
      "#":              i + 1,
      "Reference":      tx.id,
      "Date":           new Date(tx.date).toLocaleString(),
      "Actor":          tx.agentName,
      "Actor Role":     getActorRole(tx),
      "From":           getFrom(tx),
      "To":             getTo(tx),
      "Territory":      state.territories.find(t => t.id === tx.territoryId)?.name ?? "",
      "Sector":         state.sectors.find(s => s.id === tx.sectorId)?.name ?? "",
      "Type":           TX_LABEL[tx.type] ?? tx.type,
      "Amount (RWF)":   tx.amount,
      "Status":         tx.status,
      "Description":    tx.description ?? "",
    }));

    const summaryRows = [
      { "Metric": "Total Records",          "Value": filtered.length },
      { "Metric": "Completed",              "Value": completed.length },
      { "Metric": "Failed",                 "Value": failed.length },
      { "Metric": "Pending",                "Value": pending.length },
      { "Metric": "Total Volume (RWF)",     "Value": totalVol },
      { "Metric": "Success Rate",           "Value": `${successRate}%` },
      { "Metric": "Network Float (RWF)",    "Value": networkFloat },
      { "Metric": "Generated By",           "Value": `${user?.name ?? "—"} (${user?.role ?? ""})` },
      { "Metric": "Generated At",           "Value": new Date().toLocaleString() },
      { "Metric": "Date Filter From",       "Value": dateFrom || "—" },
      { "Metric": "Date Filter To",         "Value": dateTo   || "—" },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Summary");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows),      "Transactions");
    XLSX.writeFile(wb, `transaction-ledger-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Transaction Ledger" activepage="Finance" mainpage="Transactions" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Use the same admin range here before applying transaction-specific filters." />

        {/* ── KPI Summary Strip ───────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <KPI label="Total Records"    value={String(filtered.length)}   icon="bx bx-receipt"         color="text-indigo-700" bg="bg-indigo-50 dark:bg-indigo-500/10" />
          <KPI label="Completed Volume" value={`RWF ${fmtK(totalVol)}`}  icon="bx bx-transfer-alt"    color="text-green-700"  bg="bg-green-50 dark:bg-green-500/10"  />
          <KPI label="Success Rate"     value={`${successRate}%`}         icon="bx bx-check-shield"    color="text-blue-700"   bg="bg-blue-50 dark:bg-blue-500/10"    />
          <KPI label="Pending"          value={String(pending.length)}    icon="bx bx-time"            color="text-amber-700"  bg="bg-amber-50 dark:bg-amber-500/10"  />
          <KPI label="Failed"           value={String(failed.length)}     icon="bx bx-x-circle"        color="text-red-700"    bg="bg-red-50 dark:bg-red-500/10"      />
        </div>

        {/* ── Financial summary banner ────────────────────────────────────── */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-xl p-5 text-white">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wide font-semibold">Network Float</p>
              <p className="text-2xl font-extrabold mt-0.5">{fmtRWF(networkFloat)}</p>
              <p className="text-xs text-white/50 mt-0.5">{state.agents.filter(a=>a.status==="active").length} active agents</p>
            </div>
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wide font-semibold">Completed Volume</p>
              <p className="text-2xl font-extrabold mt-0.5">{fmtRWF(totalVol)}</p>
              <p className="text-xs text-white/50 mt-0.5">{completed.length} transactions</p>
            </div>
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wide font-semibold">Failed Amount</p>
              <p className="text-2xl font-extrabold mt-0.5">{fmtRWF(failed.reduce((s,t)=>s+t.amount,0))}</p>
              <p className="text-xs text-white/50 mt-0.5">{failed.length} transactions</p>
            </div>
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wide font-semibold">Pending Amount</p>
              <p className="text-2xl font-extrabold mt-0.5">{fmtRWF(pending.reduce((s,t)=>s+t.amount,0))}</p>
              <p className="text-xs text-white/50 mt-0.5">{pending.length} awaiting clearance</p>
            </div>
          </div>
        </div>

        {/* ── Filter Panel ────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm">
          <div className="flex flex-wrap gap-3 items-end">

            {/* Search */}
            <div className="flex-1 min-w-[180px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Search</label>
              <div className="relative">
                <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Actor, ref, from/to…"
                  className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
              </div>
            </div>

            {/* Status */}
            <div className="min-w-[130px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Status</label>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            {/* Actor Role */}
            <div className="min-w-[150px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Actor Role</label>
              <select value={filterActorRole} onChange={e => setFilterActorRole(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Roles</option>
                <option value="Agent">Agent</option>
                <option value="Sector Champion">Sector Champion</option>
                <option value="Territory Coordinator">Territory Coordinator</option>
                <option value="Finance">Finance</option>
              </select>
            </div>

            {/* Type */}
            <div className="min-w-[160px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Transaction Type</label>
              <select value={filterType} onChange={e => setFilterType(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Types</option>
                {Object.entries(TX_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            {/* Territory */}
            <div className="min-w-[160px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Territory</label>
              <select value={filterTerritory} onChange={e => setFilterTerritory(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Territories</option>
                {state.territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>

            {/* Date range */}
            <div className="min-w-[130px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">From Date</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
            </div>
            <div className="min-w-[130px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">To Date</label>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
            </div>

            {/* Amount range */}
            <div className="min-w-[110px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Min (RWF)</label>
              <input type="number" value={amtMin} onChange={e => setAmtMin(e.target.value)}
                placeholder="0"
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
            </div>
            <div className="min-w-[110px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Max (RWF)</label>
              <input type="number" value={amtMax} onChange={e => setAmtMax(e.target.value)}
                placeholder="∞"
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
            </div>
          </div>

          {/* Filter actions row */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-defaultborder/10">
            <p className="text-xs text-gray-400">
              Showing <strong className="text-gray-700 dark:text-white">{paged.length}</strong> of{" "}
              <strong className="text-gray-700 dark:text-white">{filtered.length}</strong> transactions
              {hasFilters && <span className="ml-1 text-indigo-500">(filtered)</span>}
            </p>
            <div className="flex gap-2">
              {hasFilters && (
                <button onClick={clearFilters}
                  className="px-3 py-1.5 border border-gray-200 dark:border-defaultborder/20 text-gray-500 dark:text-white/50 rounded-lg text-xs font-semibold hover:bg-gray-50 dark:hover:bg-bodybg transition">
                  <i className="bx bx-x mr-1"></i>Clear Filters
                </button>
              )}
              <button onClick={exportPDF}
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5 transition">
                <i className="bx bx-file-pdf text-sm"></i>Export PDF
              </button>
              <button onClick={exportExcel}
                className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 flex items-center gap-1.5 transition">
                <i className="bx bx-spreadsheet text-sm"></i>Export Excel
              </button>
            </div>
          </div>
        </div>

        {/* ── Transaction Table ────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[1000px]">
              <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10 sticky top-0">
                <tr>
                  <th className={TABLE_NO_HEADER_CLASS}>#</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Reference</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Date & Time</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Actor</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Actor Role</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">From</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">→ To</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Territory</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Type</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Amount</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-20 text-center">
                      <i className="bx bx-receipt text-5xl text-gray-200 dark:text-white/10 block mb-3"></i>
                      <p className="text-gray-400 font-medium">No transactions match your filters</p>
                      {hasFilters && (
                        <button onClick={clearFilters} className="mt-3 text-indigo-600 text-sm hover:underline">
                          Clear all filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : paged.map((tx, i) => {
                  const ter  = state.territories.find(t => t.id === tx.territoryId);
                  const from = getFrom(tx);
                  const to   = getTo(tx);
                  return (
                    <tr key={tx.id} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-500/5 transition-colors">

                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, page, PAGE_SIZE)}</td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="font-mono text-xs text-gray-400 bg-gray-50 dark:bg-bodybg px-1.5 py-0.5 rounded">{tx.id}</span>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <p className="text-xs font-medium text-gray-700 dark:text-white">
                          {new Date(tx.date).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
                        </p>
                        <p className="text-xs text-gray-400">
                          {new Date(tx.date).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <p className="text-sm font-semibold text-gray-800 dark:text-white">{tx.agentName}</p>
                        <p className="text-xs text-gray-400 font-mono">{tx.agentId}</p>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ROLE_BADGE[getActorRole(tx)] ?? "bg-gray-100 text-gray-600"}`}>
                          {getActorRole(tx)}
                        </span>
                      </td>

                      {/* FROM */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0"></div>
                          <span className="text-xs text-gray-600 dark:text-white/70">{from}</span>
                        </div>
                      </td>

                      {/* TO */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0"></div>
                          <span className="text-xs font-semibold text-gray-700 dark:text-white">{to}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs text-gray-500 whitespace-nowrap">{ter?.name ?? "—"}</td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TX_COLOR[tx.type] ?? "bg-gray-100 text-gray-600"}`}>
                          {TX_LABEL[tx.type] ?? tx.type}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span className={`font-bold text-sm ${tx.status === "failed" ? "text-red-500 line-through opacity-60" : "text-gray-900 dark:text-white"}`}>
                          {fmtRWF(tx.amount)}
                        </span>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[tx.status] ?? "bg-gray-100 text-gray-600"}`}>
                          {tx.status}
                        </span>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-defaultborder/10 bg-gray-50 dark:bg-bodybg">
              <p className="text-xs text-gray-500 dark:text-white/50">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                <span className="ml-2 text-gray-400">({PAGE_SIZE} per page)</span>
              </p>
              <div className="flex gap-1">
                <button onClick={() => setPage(1)} disabled={page === 1}
                  className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-defaultborder/20 text-gray-500 disabled:opacity-40 hover:bg-white dark:hover:bg-bodybg2 transition">
                  «
                </button>
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-defaultborder/20 text-gray-500 disabled:opacity-40 hover:bg-white dark:hover:bg-bodybg2 transition">
                  ‹ Prev
                </button>
                {Array.from({ length: Math.min(7, totalPages) }, (_, idx) => {
                  const p = Math.max(1, Math.min(totalPages - 6, page - 3)) + idx;
                  if (p < 1 || p > totalPages) return null;
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${p === page ? "bg-indigo-600 text-white border-indigo-600" : "border border-gray-200 dark:border-defaultborder/20 text-gray-500 hover:bg-white dark:hover:bg-bodybg2"}`}>
                      {p}
                    </button>
                  );
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-defaultborder/20 text-gray-500 disabled:opacity-40 hover:bg-white dark:hover:bg-bodybg2 transition">
                  Next ›
                </button>
                <button onClick={() => setPage(totalPages)} disabled={page === totalPages}
                  className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-defaultborder/20 text-gray-500 disabled:opacity-40 hover:bg-white dark:hover:bg-bodybg2 transition">
                  »
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </Fragment>
  );
};

export default AdminTransactions;
