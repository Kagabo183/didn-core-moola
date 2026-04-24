/**
 * TRANSACTIONS — Read-only monitoring for all roles.
 *
 * Scope by role:
 *   agent               → own transactions only
 *   sector_champion     → sector-wide
 *   territory_coordinator→ territory-wide
 *   finance / ANM / super_admin → system-wide
 */
import { FC, Fragment, useMemo, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF, DemoTransaction } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

// ─── Labels / colors ─────────────────────────────────────────────────────────

const TX_TYPE_LABEL: Record<string, string> = {
  cash_in:            "Cash In",
  cash_out:           "Cash Out",
  float_purchase:     "Float Purchase",
  float_loan:         "Float Loan",
  float_distribution: "Float Distribution",
};

const TX_TYPE_COLOR: Record<string, string> = {
  cash_in:            "bg-green-100 text-green-700",
  cash_out:           "bg-red-100 text-red-700",
  float_purchase:     "bg-blue-100 text-blue-700",
  float_loan:         "bg-orange-100 text-orange-700",
  float_distribution: "bg-purple-100 text-purple-700",
};

const STATUS_COLOR: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  pending:   "bg-yellow-100 text-yellow-700",
  failed:    "bg-red-100 text-red-700",
};

const ACTOR_ROLE: Record<string, string> = {
  cash_in:            "Agent",
  cash_out:           "Agent",
  float_purchase:     "Agent",
  float_loan:         "Finance",
  float_distribution: "Finance / TC",
};

const getReceiver = (tx: DemoTransaction): string => {
  if (tx.type === "float_distribution") {
    if (tx.description?.includes("sent to")) {
      const m = tx.description.match(/sent to (.+)/);
      return m ? m[1] : "Agent";
    }
    if (tx.description?.includes("received from")) return tx.agentName;
    return "Agent";
  }
  if (tx.type === "float_purchase") return "DDIN Float Mgmt";
  if (tx.type === "float_loan")     return tx.agentName;
  return "Customer";
};

// ─── KPI card ────────────────────────────────────────────────────────────────

const KPI: FC<{ label: string; value: string; sub?: string; icon: string; color: string; bg: string }> = ({ label, value, sub, icon, color, bg }) => (
  <div className={`${bg} rounded-xl p-4 flex items-center gap-3`}>
    <div className={`w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0`}>
      <i className={`${icon} text-xl ${color}`}></i>
    </div>
    <div>
      <p className={`text-lg font-bold leading-tight ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 dark:text-white/50">{label}</p>
      {sub && <p className={`text-xs mt-0.5 opacity-70 ${color}`}>{sub}</p>}
    </div>
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const PAGE_SIZE = 20;

const AgentTransactions: FC = () => {
  const { user } = useAuth();
  const role = user?.role ?? "agent";
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const isWide = role === "finance" || role === "super_admin" || role === "agent_network_manager";

  // ── Filters ─────────────────────────────────────────────────────────────
  const [filterStatus,    setFilterStatus]    = useState("all");
  const [filterType,      setFilterType]      = useState("all");
  const [filterTerritory, setFilterTerritory] = useState("all");
  const [dateFrom,        setDateFrom]        = useState("");
  const [dateTo,          setDateTo]          = useState("");
  const [amtMin,          setAmtMin]          = useState("");
  const [amtMax,          setAmtMax]          = useState("");
  const [page,            setPage]            = useState(1);
  const [search,          setSearch]          = useState("");

  // ── Role-scoped base pool ────────────────────────────────────────────────
  const baseTx = useMemo(() => {
    let pool = state.transactions;
    if (role === "agent") {
      const myAgent = state.agents.find(a => a.id === user?.agentId) ?? state.agents[0];
      pool = pool.filter(t => t.agentId === myAgent?.id);
    } else if (role === "sector_champion") {
      pool = pool.filter(t => t.sectorId === (user?.sectorId ?? state.sectors[0]?.id));
    } else if (role === "territory_coordinator") {
      pool = pool.filter(t => t.territoryId === (user?.territoryId ?? state.territories[0]?.id));
    }
    return pool;
  }, [state.transactions, role, user, state.agents, state.sectors, state.territories]);

  const rangeBaseTx = useMemo(
    () => filterByAdminRange(baseTx, selectedRange, (transaction) => transaction.date),
    [baseTx, selectedRange],
  );

  // ── Apply filters ────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    setPage(1);
    return rangeBaseTx.filter(t => {
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterType   !== "all" && t.type   !== filterType)   return false;
      if (filterTerritory !== "all" && t.territoryId !== filterTerritory) return false;
      if (dateFrom && new Date(t.date) < new Date(dateFrom)) return false;
      if (dateTo   && new Date(t.date) > new Date(dateTo + "T23:59:59")) return false;
      const min = parseFloat(amtMin); if (!isNaN(min) && t.amount < min) return false;
      const max = parseFloat(amtMax); if (!isNaN(max) && t.amount > max) return false;
      if (search && !t.agentName.toLowerCase().includes(search.toLowerCase()) &&
          !t.id.toLowerCase().includes(search.toLowerCase()) &&
          !t.description?.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeBaseTx, filterStatus, filterType, filterTerritory, dateFrom, dateTo, amtMin, amtMax, search]);

  // ── Pagination ───────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ── KPIs ────────────────────────────────────────────────────────────────
  const completedVol   = filtered.filter(t => t.status === "completed").reduce((s, t) => s + t.amount, 0);
  const completedCount = filtered.filter(t => t.status === "completed").length;
  const pendingCount   = filtered.filter(t => t.status === "pending").length;
  const failedCount    = filtered.filter(t => t.status === "failed").length;

  // ── Export PDF ───────────────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF();
    const now = new Date().toLocaleString();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header band
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pageWidth, 36, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("MoolaCore — Transaction Report", 14, 14);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${now}  |  By: ${user?.name ?? "—"} (${role.replace(/_/g, " ")})`, 14, 24);
    doc.text(`Filters: Status=${filterStatus} | Type=${filterType} | Records=${filtered.length}`, 14, 32);

    doc.setTextColor(30, 30, 30);
    let y = 48;

    // Summary
    doc.setFillColor(248, 250, 252);
    doc.rect(14, y - 4, pageWidth - 28, 28, "F");
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Summary", 18, y + 2);
    doc.setFont("helvetica", "normal");
    doc.text(`Total Volume (Completed): ${fmtRWF(completedVol)}`, 18, y + 10);
    doc.text(`Completed: ${completedCount}  |  Pending: ${pendingCount}  |  Failed: ${failedCount}`, 18, y + 18);
    y += 36;

    // Table header
    doc.setFillColor(99, 102, 241);
    doc.setTextColor(255, 255, 255);
    doc.rect(14, y, pageWidth - 28, 8, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("#",     16,  y + 5.5);
    doc.text("Ref",   24,  y + 5.5);
    doc.text("Actor", 60,  y + 5.5);
    doc.text("Role",  110, y + 5.5);
    doc.text("Type",  140, y + 5.5);
    doc.text("Amount",170, y + 5.5);
    doc.text("Status",195, y + 5.5);
    y += 10;

    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "normal");
    filtered.slice(0, 200).forEach((tx, i) => {
      if (y > 272) { doc.addPage(); y = 20; }
      if (i % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y - 1, pageWidth - 28, 7, "F");
      }
      doc.text(String(i + 1),               16,  y + 4.5);
      doc.text(tx.id.substring(0, 14),       24,  y + 4.5);
      doc.text(tx.agentName.substring(0, 22),60,  y + 4.5);
      doc.text(ACTOR_ROLE[tx.type] ?? "Agent", 110, y + 4.5);
      doc.text((TX_TYPE_LABEL[tx.type] ?? tx.type).substring(0, 18), 140, y + 4.5);
      doc.text(fmtRWF(tx.amount),            170, y + 4.5);
      doc.text(tx.status,                    195, y + 4.5);
      y += 7;
    });

    doc.save(`transactions-report-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // ── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    const rows = filtered.map((tx, i) => ({
      "#":                 i + 1,
      "Reference":         tx.id,
      "Actor":             tx.agentName,
      "Actor Role":        ACTOR_ROLE[tx.type] ?? "Agent",
      "Receiver":          getReceiver(tx),
      "Territory":         state.territories.find(t => t.id === tx.territoryId)?.name ?? "",
      "Sector":            state.sectors.find(s => s.id === tx.sectorId)?.name ?? "",
      "Type":              TX_TYPE_LABEL[tx.type] ?? tx.type,
      "Amount (RWF)":      tx.amount,
      "Status":            tx.status,
      "Date":              new Date(tx.date).toLocaleString(),
      "Description":       tx.description ?? "",
    }));

    const summary = [
      { "Metric": "Total Transactions", "Value": filtered.length },
      { "Metric": "Completed Volume",   "Value": completedVol    },
      { "Metric": "Completed",          "Value": completedCount  },
      { "Metric": "Pending",            "Value": pendingCount    },
      { "Metric": "Failed",             "Value": failedCount     },
      { "Metric": "Generated By",       "Value": `${user?.name ?? "—"} (${role})` },
      { "Metric": "Generated At",       "Value": new Date().toLocaleString() },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows),    "Transactions");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Summary");
    XLSX.writeFile(wb, `transactions-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const clearFilters = () => {
    setFilterStatus("all"); setFilterType("all"); setFilterTerritory("all");
    setDateFrom(""); setDateTo(""); setAmtMin(""); setAmtMax(""); setSearch("");
  };

  const hasFilters = filterStatus !== "all" || filterType !== "all" || filterTerritory !== "all" ||
    dateFrom || dateTo || amtMin || amtMax || search;

  return (
    <Fragment>
      <Pageheader currentpage="Transactions" activepage="Finance" mainpage="Transactions" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Filter all transaction analytics and rows using the shared selected date range." />

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPI label={`${rangeMeta.shortLabel} Transactions`} value={String(filtered.length)}  icon="bx bx-receipt"      color="text-indigo-700" bg="bg-indigo-50 dark:bg-indigo-500/10" />
          <KPI label="Completed Volume"   value={fmtRWF(completedVol)}      icon="bx bx-transfer-alt" color="text-green-700"  bg="bg-green-50 dark:bg-green-500/10"  />
          <KPI label="Pending"            value={String(pendingCount)}       icon="bx bx-time"         color="text-amber-700"  bg="bg-amber-50 dark:bg-amber-500/10"  />
          <KPI label="Failed"             value={String(failedCount)}        icon="bx bx-x-circle"     color="text-red-700"    bg="bg-red-50 dark:bg-red-500/10"      />
        </div>

        {/* Filter Panel */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm">
          <div className="flex flex-wrap gap-3 items-end">

            {/* Search */}
            <div className="flex-1 min-w-[160px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Search</label>
              <div className="relative">
                <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Actor, ID, description…"
                  className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
              </div>
            </div>

            {/* Status */}
            <div className="min-w-[120px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Status</label>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            {/* Type */}
            <div className="min-w-[150px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Type</label>
              <select value={filterType} onChange={e => setFilterType(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                <option value="all">All Types</option>
                {Object.entries(TX_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            {/* Territory (finance/admin/ANM only) */}
            {isWide && (
              <div className="min-w-[150px]">
                <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">Territory</label>
                <select value={filterTerritory} onChange={e => setFilterTerritory(e.target.value)}
                  className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
                  <option value="all">All Territories</option>
                  {state.territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )}

            {/* Date from */}
            <div className="min-w-[130px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">From</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
            </div>

            {/* Date to */}
            <div className="min-w-[130px]">
              <label className="text-xs font-semibold text-gray-500 dark:text-white/50 mb-1 block">To</label>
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

            {/* Actions */}
            <div className="flex gap-2 items-end pb-0.5">
              {hasFilters && (
                <button onClick={clearFilters}
                  className="px-3 py-2 border border-gray-200 dark:border-defaultborder/20 text-gray-500 dark:text-white/50 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-bodybg transition">
                  Clear
                </button>
              )}
              <button onClick={exportPDF}
                className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5 transition">
                <i className="bx bx-file-pdf text-base"></i>PDF
              </button>
              <button onClick={exportExcel}
                className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 flex items-center gap-1.5 transition">
                <i className="bx bx-spreadsheet text-base"></i>Excel
              </button>
            </div>
          </div>

          <p className="text-xs text-gray-400 mt-3">
            Showing <strong className="text-gray-700 dark:text-white">{paged.length}</strong> of{" "}
            <strong className="text-gray-700 dark:text-white">{filtered.length}</strong> transactions
          </p>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                <tr>
                  <th className={TABLE_NO_HEADER_CLASS}>#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Reference</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Actor</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Actor Role</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Receiver</th>
                  {isWide && <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Territory</th>}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Type</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={isWide ? 10 : 9} className="py-16 text-center text-gray-400">
                      <i className="bx bx-receipt text-4xl mb-2 block"></i>
                      No transactions match the current filters.
                    </td>
                  </tr>
                ) : paged.map((tx, i) => {
                  const ter = state.territories.find(t => t.id === tx.territoryId);
                  return (
                    <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-bodybg transition-colors">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, page, PAGE_SIZE)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-400 whitespace-nowrap">{tx.id}</td>
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-white whitespace-nowrap">{tx.agentName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs font-semibold text-gray-500 dark:text-white/50">{ACTOR_ROLE[tx.type] ?? "Agent"}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 dark:text-white/60 whitespace-nowrap">{getReceiver(tx)}</td>
                      {isWide && <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{ter?.name ?? "—"}</td>}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TX_TYPE_COLOR[tx.type] ?? "bg-gray-100 text-gray-600"}`}>
                          {TX_TYPE_LABEL[tx.type] ?? tx.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800 dark:text-white whitespace-nowrap">{fmtRWF(tx.amount)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[tx.status] ?? "bg-gray-100 text-gray-600"}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-defaultborder/10">
              <p className="text-xs text-gray-400">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </p>
              <div className="flex gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-defaultborder/20 text-gray-600 dark:text-white/60 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-bodybg transition">
                  ‹ Prev
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${p === page ? "bg-indigo-600 text-white" : "border border-gray-200 dark:border-defaultborder/20 text-gray-600 dark:text-white/60 hover:bg-gray-50 dark:hover:bg-bodybg"}`}>
                      {p}
                    </button>
                  );
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-defaultborder/20 text-gray-600 dark:text-white/60 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-bodybg transition">
                  Next ›
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </Fragment>
  );
};

export default AgentTransactions;
