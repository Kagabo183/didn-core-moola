/**
 * FINANCE — RECONCILIATION
 * Shows all float purchases and distributions that need
 * to be verified against bank/MoMo statements.
 * Finance team can mark rows as reconciled or flag them.
 */
import { FC, Fragment, useMemo, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import type { DemoTransaction } from "../../store/demoStore";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

// ── Reconciliation status augments the base tx ────────────────────────────
type ReconStatus = "pending" | "reconciled" | "flagged";

interface ReconRow extends DemoTransaction {
  reconStatus: ReconStatus;
}

// Only float-relevant types need reconciliation
const RECON_TYPES: DemoTransaction["type"][] = [
  "float_purchase",
  "float_distribution",
  "float_loan",
];

const RECON_LABELS: Record<DemoTransaction["type"], string> = {
  cash_in:             "Cash In",
  cash_out:            "Cash Out",
  float_purchase:      "Float Purchase",
  float_loan:          "Float Loan",
  float_distribution:  "Distribution",
};

const TYPE_COLORS: Record<DemoTransaction["type"], string> = {
  cash_in:             "bg-blue-100 text-blue-700",
  cash_out:            "bg-orange-100 text-orange-700",
  float_purchase:      "bg-purple-100 text-purple-700",
  float_loan:          "bg-yellow-100 text-yellow-700",
  float_distribution:  "bg-green-100 text-green-700",
};

const RECON_COLORS: Record<ReconStatus, string> = {
  pending:    "bg-yellow-100 text-yellow-700",
  reconciled: "bg-green-100 text-green-700",
  flagged:    "bg-red-100 text-red-700",
};

const Stat = ({ label, value, icon, bg }: any) => (
  <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
    <div className="flex items-center gap-3 mb-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bg}`}>
        <i className={`${icon} text-lg`}></i>
      </div>
      <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">{label}</p>
    </div>
    <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
  </div>
);

const FinanceReconciliation: FC = () => {
  const { state } = useDemoStore();

  // Seed reconciliation state from transactions (only float types)
  const [rows, setRows] = useState<ReconRow[]>(() =>
    state.transactions
      .filter(tx => RECON_TYPES.includes(tx.type))
      .slice(0, 80)
      .map(tx => ({
        ...tx,
        // pending/failed base transactions start as pending recon; completed ones are reconciled by default
        reconStatus: tx.status === "completed" ? "reconciled" : "pending",
      }))
  );

  const [filter, setFilter]   = useState<ReconStatus | "all">("all");
  const [typeFilter, setTypeFilter] = useState<DemoTransaction["type"] | "all">("all");
  const [search, setSearch]   = useState("");

  const markRow = (id: string, status: ReconStatus) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, reconStatus: status } : r));

  const markAll = (status: ReconStatus) =>
    setRows(prev => prev.map(r => visible.find(v => v.id === r.id) ? { ...r, reconStatus: status } : r));

  const stats = useMemo(() => ({
    total:      rows.length,
    reconciled: rows.filter(r => r.reconStatus === "reconciled").length,
    pending:    rows.filter(r => r.reconStatus === "pending").length,
    flagged:    rows.filter(r => r.reconStatus === "flagged").length,
    totalAmt:   rows.reduce((s, r) => s + r.amount, 0),
  }), [rows]);

  const visible = useMemo(() =>
    rows
      .filter(r => filter === "all" || r.reconStatus === filter)
      .filter(r => typeFilter === "all" || r.type === typeFilter)
      .filter(r => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return r.id.toLowerCase().includes(q) || r.agentName.toLowerCase().includes(q);
      }),
    [rows, filter, typeFilter, search]
  );

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const now = new Date().toLocaleString();

    // ── Header bar ──────────────────────────────────────────────────────
    doc.setFillColor(30, 41, 59); // slate-800
    doc.rect(0, 0, 297, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("DDIN — Finance Reconciliation Report", 14, 13);

    // ── Meta row ────────────────────────────────────────────────────────
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${now}   |   Total rows: ${visible.length}   |   Reconciled: ${visible.filter(r=>r.reconStatus==="reconciled").length}   |   Pending: ${visible.filter(r=>r.reconStatus==="pending").length}   |   Flagged: ${visible.filter(r=>r.reconStatus==="flagged").length}`, 14, 27);

    // ── Table ────────────────────────────────────────────────────────────
    autoTable(doc, {
      startY: 32,
      head: [["No.", "Tx ID", "Agent", "Type", "Amount (RWF)", "Tx Status", "Recon Status", "Date"]],
      body: visible.map((row, i) => [
        getRowNumber(i, 1, visible.length || 1),
        row.id,
        row.agentName,
        RECON_LABELS[row.type],
        row.amount.toLocaleString(),
        row.status,
        row.reconStatus,
        row.date,
      ]),
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: "center", cellWidth: 8 },
        4: { halign: "right" },
        5: { halign: "center" },
        6: {
          halign: "center",
          fontStyle: "bold",
        },
      },
      didParseCell: (data) => {
        if (data.column.index === 6 && data.section === "body") {
          const val = data.cell.text[0];
          if (val === "reconciled") data.cell.styles.textColor = [21, 128, 61];
          else if (val === "flagged")    data.cell.styles.textColor = [185, 28, 28];
          else                           data.cell.styles.textColor = [161, 98, 7];
        }
        if (data.column.index === 5 && data.section === "body") {
          const val = data.cell.text[0];
          if (val === "completed") data.cell.styles.textColor = [21, 128, 61];
          else if (val === "failed") data.cell.styles.textColor = [185, 28, 28];
        }
      },
      margin: { left: 14, right: 14 },
    });

    doc.save("finance-reconciliation.pdf");
  };

  const exportExcel = () => {
    const data = visible.map(row => ({
      "Tx ID": row.id,
      Agent: row.agentName,
      Type: RECON_LABELS[row.type],
      Amount: row.amount,
      "Tx Status": row.status,
      Recon: row.reconStatus,
      Date: row.date,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reconciliation");
    XLSX.writeFile(wb, "finance-reconciliation.xlsx");
  };

  return (
    <Fragment>
      <Pageheader
        currentpage="Reconciliation"
        activepage="Finance"
        mainpage="Reconciliation"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Stat label="Total Entries"  value={stats.total}      icon="bx bx-list-ul"          bg="bg-blue-100 dark:bg-blue-500/20 text-blue-600" />
        <Stat label="Reconciled"     value={stats.reconciled} icon="bx bx-check-circle"      bg="bg-green-100 dark:bg-green-500/20 text-green-600" />
        <Stat label="Pending Review" value={stats.pending}    icon="bx bx-time-five"          bg="bg-yellow-100 dark:bg-yellow-500/20 text-yellow-600" />
        <Stat label="Flagged"        value={stats.flagged}    icon="bx bx-error-circle"       bg="bg-red-100 dark:bg-red-500/20 text-red-600" />
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 mb-4 flex flex-wrap gap-3 items-center">
        <input
          className="border border-gray-200 dark:border-defaultborder/20 rounded-lg px-3 py-2 text-sm bg-white dark:bg-bodybg focus:outline-none focus:ring-2 focus:ring-primary/30 w-52"
          placeholder="Search ID or agent…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border border-gray-200 dark:border-defaultborder/20 rounded-lg px-3 py-2 text-sm bg-white dark:bg-bodybg"
          value={filter}
          onChange={e => setFilter(e.target.value as ReconStatus | "all")}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="reconciled">Reconciled</option>
          <option value="flagged">Flagged</option>
        </select>
        <select
          className="border border-gray-200 dark:border-defaultborder/20 rounded-lg px-3 py-2 text-sm bg-white dark:bg-bodybg"
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value as DemoTransaction["type"] | "all")}
        >
          <option value="all">All types</option>
          {RECON_TYPES.map(t => (
            <option key={t} value={t}>{RECON_LABELS[t]}</option>
          ))}
        </select>
        <div className="ml-auto flex gap-2">
          <button
            onClick={exportPdf}
            className="bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
          >
            Export PDF
          </button>
          <button
            onClick={exportExcel}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
          >
            Export Excel
          </button>
          <button
            onClick={() => markAll("reconciled")}
            className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
          >
            Mark Visible Reconciled
          </button>
          <button
            onClick={() => markAll("flagged")}
            className="bg-red-500 hover:bg-red-600 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
          >
            Flag Visible
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-bodybg3">
              <tr>
                <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Tx ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Agent</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Type</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Tx Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Recon</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-white/50 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-defaultborder/10">
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-gray-400 text-sm">No transactions match the current filters.</td>
                </tr>
              ) : visible.map((row, index) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-700 dark:text-white/70">{row.id}</td>
                  <td className="px-4 py-3 text-gray-800 dark:text-white/80">{row.agentName}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[row.type]}`}>
                      {RECON_LABELS[row.type]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                    {fmtRWF(row.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      row.status === "completed" ? "bg-green-100 text-green-700"
                        : row.status === "pending" ? "bg-yellow-100 text-yellow-700"
                        : "bg-red-100 text-red-700"
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-white/50 text-xs whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${RECON_COLORS[row.reconStatus]}`}>
                      {row.reconStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-center">
                      {row.reconStatus !== "reconciled" && (
                        <button
                          onClick={() => markRow(row.id, "reconciled")}
                          title="Mark reconciled"
                          className="w-7 h-7 rounded-lg bg-green-100 hover:bg-green-200 text-green-700 flex items-center justify-center transition"
                        >
                          <i className="bx bx-check text-sm"></i>
                        </button>
                      )}
                      {row.reconStatus !== "flagged" && (
                        <button
                          onClick={() => markRow(row.id, "flagged")}
                          title="Flag for review"
                          className="w-7 h-7 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 flex items-center justify-center transition"
                        >
                          <i className="bx bx-flag text-sm"></i>
                        </button>
                      )}
                      {row.reconStatus !== "pending" && (
                        <button
                          onClick={() => markRow(row.id, "pending")}
                          title="Reset to pending"
                          className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition"
                        >
                          <i className="bx bx-reset text-sm"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100 dark:border-defaultborder/10 text-xs text-gray-400">
          Showing {visible.length} of {rows.length} float transactions
        </div>
      </div>
    </Fragment>
  );
};

export default FinanceReconciliation;
