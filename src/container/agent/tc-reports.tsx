/**
 * TC — REPORTS PAGE
 * Single purpose: generate and export territory reports.
 * Date filter + summary cards + transaction table + PDF/Excel export.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { useAuth } from "../../components/common/contextapi";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { pdfHeader, pdfSummaryBox, pdfSection, pdfTable, pdfFooters } from "../../lib/pdfUtils";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

const txTypeLabel: Record<string, string> = {
  cash_in: "Cash In", cash_out: "Cash Out", float_purchase: "Float Purchase",
  float_loan: "Float Loan", float_distribution: "Distribution",
};

const TCReports: FC = () => {
  const { user } = useAuth();
  const { state, getAgentsByTerritory, getSectorsByTerritory, getTerritoryFloatTotal } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const myTerritoryId = user?.territoryId ?? state.territories[0]?.id ?? "TER-01";
  const myTerritory   = state.territories.find(t => t.id === myTerritoryId);

  const myAgents   = getAgentsByTerritory(myTerritoryId);
  const mySectors  = getSectorsByTerritory(myTerritoryId);
  const floatTotal = getTerritoryFloatTotal(myTerritoryId);

  const reportTx = useMemo(
    () => filterByAdminRange(
      state.transactions.filter((transaction) => transaction.territoryId === myTerritoryId),
      selectedRange,
      (transaction) => transaction.date,
    ),
    [myTerritoryId, selectedRange, state.transactions],
  );
  const completed = reportTx.filter(t => t.status === "completed");
  const failed    = reportTx.filter(t => t.status === "failed");
  const volume    = completed.reduce((s, t) => s + t.amount, 0);

  const TX_PAGE_SIZE  = 20;
  const [txPage, setTxPage] = useState(1);
  const txTotalPages = Math.max(1, Math.ceil(reportTx.length / TX_PAGE_SIZE));
  const safeTxPage   = Math.min(txPage, txTotalPages);
  const pagedTx      = reportTx.slice((safeTxPage - 1) * TX_PAGE_SIZE, safeTxPage * TX_PAGE_SIZE);

  const exportPDF = () => {
    const doc = new jsPDF();
    const activeCount = myAgents.filter(a => a.status === "active").length;
    let y = pdfHeader(doc, `Territory Report — ${myTerritory?.name ?? "Territory"}`, [
      `Coordinator: ${myTerritory?.coordinatorName ?? "—"}  ·  Period: ${rangeMeta.label}`,
    ]);

    y = pdfSummaryBox(doc, y, [
      { label: "Transactions",      value: String(reportTx.length) },
      { label: "Completed Volume",  value: fmtRWF(volume) },
      { label: "Failed",            value: String(failed.length) },
      { label: "Territory Float",   value: fmtRWF(floatTotal) },
      { label: "Active Agents",     value: `${activeCount} / ${myAgents.length}` },
      { label: "Sectors",           value: String(mySectors.length) },
    ], 3);

    y = pdfSection(doc, y, "Transaction Ledger");
    pdfTable(doc, {
      startY: y,
      head: [["#", "Reference", "Agent", "Sector", "Type", "Amount (RWF)", "Status", "Date"]],
      body: reportTx.slice(0, 300).map((t, i) => [
        i + 1,
        t.id,
        t.agentName,
        state.sectors.find(s => s.id === t.sectorId)?.name ?? "—",
        txTypeLabel[t.type] ?? t.type,
        fmtRWF(t.amount),
        t.status,
        new Date(t.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      ]),
      columnStyles: {
        0: { cellWidth: 8 },
        5: { halign: "right" },
      },
    });

    pdfFooters(doc);
    doc.save(`territory-report-${selectedRange}-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportExcel = () => {
    const txRows = reportTx.map(t => ({
      "ID": t.id,
      "Agent": t.agentName,
      "Sector": state.sectors.find(s => s.id === t.sectorId)?.name ?? "",
      "Type": txTypeLabel[t.type] ?? t.type,
      "Amount (RWF)": t.amount,
      "Status": t.status,
      "Date": new Date(t.date).toLocaleString(),
    }));
    const agentRows = myAgents.map(a => ({
      "Name": a.name,
      "Phone": a.phone,
      "Sector": mySectors.find(s => s.id === a.sectorId)?.name ?? "",
      "Status": a.status,
      "Float (RWF)": a.floatBalance,
      "Volume (RWF)": a.totalVolume,
      "Txns": a.txCount,
      "Last Active": a.lastActive,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows), "Transactions");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(agentRows), "Agents");
    XLSX.writeFile(wb, `territory-report-${selectedRange}.xlsx`);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Reports" activepage="Territory Coordinator" mainpage="Reports" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Keep territory reports aligned with the shared dashboard date range." />

        {/* Period selector + Export buttons */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-gray-700 dark:text-white">Period:</span>
          <span className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white">{rangeMeta.label}</span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={exportPDF}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5"
            >
              <i className="bx bx-file-pdf" /> Export PDF
            </button>
            <button
              onClick={exportExcel}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 flex items-center gap-1.5"
            >
              <i className="bx bx-spreadsheet" /> Export Excel
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Transactions",  value: String(reportTx.length) },
            { label: "Volume",        value: fmtRWF(volume) },
            { label: "Failed",        value: String(failed.length) },
            { label: "Active Agents", value: `${myAgents.filter(a => a.status === "active").length} / ${myAgents.length}` },
          ].map(c => (
            <div key={c.label} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
              <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">{c.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{c.value}</p>
            </div>
          ))}
        </div>

        {/* Transaction Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm overflow-x-auto">
          <h3 className="font-semibold text-gray-800 dark:text-white mb-4">
            Transactions — {rangeMeta.label}
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                {["ID", "Agent", "Sector", "Type", "Amount", "Status", "Date"].map(h => (
                  <th key={h} className="pb-2 font-semibold text-gray-500 text-xs">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedTx.map((tx, index) => {
                const sc: Record<string, string> = {
                  completed: "text-green-600 bg-green-50",
                  pending:   "text-yellow-600 bg-yellow-50",
                  failed:    "text-red-600 bg-red-50",
                };
                const sec = state.sectors.find(s => s.id === tx.sectorId);
                return (
                  <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safeTxPage, TX_PAGE_SIZE)}</td>
                    <td className="py-2.5 font-mono text-xs text-gray-400">{tx.id}</td>
                    <td className="py-2.5 font-medium text-gray-800 dark:text-white">{tx.agentName}</td>
                    <td className="py-2.5 text-xs text-gray-500">{sec?.name ?? "—"}</td>
                    <td className="py-2.5 text-gray-600">{txTypeLabel[tx.type] ?? tx.type}</td>
                    <td className="py-2.5 font-semibold text-gray-800 dark:text-white">{fmtRWF(tx.amount)}</td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${sc[tx.status] ?? "bg-gray-100 text-gray-600"}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-gray-400">
                      {new Date(tx.date).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                );
              })}
              {reportTx.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400 text-sm">No transactions for this period.</td>
                </tr>
              )}
            </tbody>
          </table>
          <TablePagination
            page={safeTxPage}
            totalPages={txTotalPages}
            totalItems={reportTx.length}
            pageSize={TX_PAGE_SIZE}
            onChange={setTxPage}
            itemLabel="transactions"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default TCReports;
