/**
 * REPORTS — Network summary report.
 * Accessible by: ANM, TC, SC, Finance, Super Admin.
 * Data from demoStore — real agents, transactions, float.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF, fmtK } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── Component ────────────────────────────────────────────────────────────────

const Reports: FC = () => {
  const { user } = useAuth();
  const role = user?.role ?? "agent_network_manager";

  const {
    state,
    getAgentsBySector, getAgentsByTerritory,
    getNetworkFloatTotal,
  } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  // ── Role-scoped agent pool ───────────────────────────────────────────────
  const scopedAgents = useMemo(() => {
    if (role === "sector_champion")       return getAgentsBySector(user?.sectorId ?? "SEC-01");
    if (role === "territory_coordinator") return getAgentsByTerritory(user?.territoryId ?? "TER-01");
    return state.agents;
  }, [role, user, state.agents, getAgentsBySector, getAgentsByTerritory]);

  const agentIds = new Set(scopedAgents.map(a => a.id));

  // ── Period transactions ──────────────────────────────────────────────────
  const allTx = useMemo(
    () => filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date),
    [selectedRange, state.transactions],
  );
  const scopedTx = allTx.filter(t => agentIds.has(t.agentId));

  const completedTx = scopedTx.filter(t => t.status === "completed");
  const failedTx    = scopedTx.filter(t => t.status === "failed");
  const pendingTx   = scopedTx.filter(t => t.status === "pending");

  const totalVol    = completedTx.reduce((s, t) => s + t.amount, 0);
  const successPct  = scopedTx.length ? Math.round((completedTx.length / scopedTx.length) * 100) : 0;

  // ── Top agents by volume ─────────────────────────────────────────────────
  const topAgents = useMemo(() => {
    const map: Record<string, { name: string; vol: number; count: number; id: string }> = {};
    completedTx.forEach(t => {
      if (!map[t.agentId]) map[t.agentId] = { id: t.agentId, name: t.agentName, vol: 0, count: 0 };
      map[t.agentId].vol   += t.amount;
      map[t.agentId].count += 1;
    });
    return Object.values(map).sort((a, b) => b.vol - a.vol).slice(0, 10);
  }, [completedTx]);

  const maxVol = Math.max(...topAgents.map(a => a.vol), 1);

  // ── Type breakdown ───────────────────────────────────────────────────────
  const typeBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    completedTx.forEach(t => { map[t.type] = (map[t.type] ?? 0) + t.amount; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [completedTx]);

  // ── Float snapshot ───────────────────────────────────────────────────────
  const totalFloat = scopedAgents.reduce((s, a) => s + a.floatBalance, 0);
  const lowFloat   = scopedAgents.filter(a => a.floatBalance < 20000);
  const activeCount= scopedAgents.filter(a => a.status === "active").length;

  const FLOAT_PAGE_SIZE  = 20;
  const [floatPage, setFloatPage] = useState(1);
  const sortedAgents     = [...scopedAgents].sort((a, b) => b.floatBalance - a.floatBalance);
  const floatTotalPages  = Math.max(1, Math.ceil(sortedAgents.length / FLOAT_PAGE_SIZE));
  const safeFloatPage    = Math.min(floatPage, floatTotalPages);
  const pagedFloatAgents = sortedAgents.slice((safeFloatPage - 1) * FLOAT_PAGE_SIZE, safeFloatPage * FLOAT_PAGE_SIZE);

  // ── Territory breakdown (for wide roles) ────────────────────────────────
  const isWide = role === "finance" || role === "super_admin" || role === "agent_network_manager";
  const terBreakdown = isWide ? state.territories.map(ter => {
    const agents = state.agents.filter(a => a.territoryId === ter.id);
    const terTx  = completedTx.filter(t => t.territoryId === ter.id);
    return { name: ter.name, agentCount: agents.length, vol: terTx.reduce((s, t) => s + t.amount, 0), txCount: terTx.length };
  }) : [];

  // ── Export PDF ───────────────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF();
    const pw  = doc.internal.pageSize.getWidth();
    const now = new Date().toLocaleString();
    const periodLabel = rangeMeta.label;

    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pw, 38, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15); doc.setFont("helvetica", "bold");
    doc.text("MoolaCore — Network Report", 14, 14);
    doc.setFontSize(9); doc.setFont("helvetica", "normal");
    doc.text(`Period: ${periodLabel}  |  Role: ${role.replace(/_/g, " ")}  |  By: ${user?.name ?? "—"}`, 14, 24);
    doc.text(`Generated: ${now}`, 14, 32);

    doc.setTextColor(30, 30, 30);
    let y = 50;

    // Summary box
    doc.setFillColor(248, 250, 252);
    doc.rect(14, y - 4, pw - 28, 36, "F");
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold"); doc.text("Summary", 18, y + 2);
    doc.setFont("helvetica", "normal");
    doc.text(`Total Volume (Completed): ${fmtRWF(totalVol)}`, 18, y + 10);
    doc.text(`Transactions: ${scopedTx.length}  |  Completed: ${completedTx.length}  |  Failed: ${failedTx.length}  |  Pending: ${pendingTx.length}`, 18, y + 18);
    doc.text(`Success Rate: ${successPct}%  |  Network Float: ${fmtRWF(totalFloat)}  |  Active Agents: ${activeCount}`, 18, y + 26);
    y += 44;

    // Top agents
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.text("Top Agents by Volume", 14, y); y += 8;
    doc.setFontSize(8); doc.setFont("helvetica", "normal");
    topAgents.forEach((a, i) => {
      doc.text(`${i + 1}. ${a.name} (${a.id})  —  ${fmtRWF(a.vol)}  (${a.count} txns)`, 14, y);
      y += 6;
      if (y > 272) { doc.addPage(); y = 20; }
    });
    y += 4;

    // Type breakdown
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.text("Volume by Type", 14, y); y += 8;
    doc.setFontSize(8); doc.setFont("helvetica", "normal");
    typeBreakdown.forEach(([type, amt]) => {
      doc.text(`${TX_TYPE_LABEL[type] ?? type}: ${fmtRWF(amt)}`, 14, y);
      y += 6;
    });

    doc.save(`report-${selectedRange}-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // ── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    const summaryRows = [
      { "Metric": "Period",            "Value": rangeMeta.shortLabel },
      { "Metric": "Total Transactions","Value": scopedTx.length },
      { "Metric": "Completed",         "Value": completedTx.length },
      { "Metric": "Failed",            "Value": failedTx.length },
      { "Metric": "Pending",           "Value": pendingTx.length },
      { "Metric": "Total Volume",      "Value": totalVol },
      { "Metric": "Success Rate",      "Value": `${successPct}%` },
      { "Metric": "Network Float",     "Value": totalFloat },
      { "Metric": "Active Agents",     "Value": activeCount },
    ];

    const txRows = scopedTx.map((t, i) => ({
      "#":            i + 1,
      "Reference":    t.id,
      "Agent":        t.agentName,
      "Type":         TX_TYPE_LABEL[t.type] ?? t.type,
      "Amount (RWF)": t.amount,
      "Status":       t.status,
      "Territory":    state.territories.find(ter => ter.id === t.territoryId)?.name ?? "",
      "Sector":       state.sectors.find(s => s.id === t.sectorId)?.name ?? "",
      "Date":         new Date(t.date).toLocaleString(),
    }));

    const agentRows = scopedAgents.map((a, i) => ({
      "#":              i + 1,
      "Agent ID":       a.id,
      "Name":           a.name,
      "Phone":          a.phone,
      "Sector":         state.sectors.find(s => s.id === a.sectorId)?.name ?? "",
      "Territory":      state.territories.find(t => t.id === a.territoryId)?.name ?? "",
      "Status":         a.status,
      "Float (RWF)":    a.floatBalance,
      "Total Vol (RWF)":a.totalVolume,
      "Tx Count":       a.txCount,
    }));

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Summary");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows),      "Transactions");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(agentRows),   "Agents");
    XLSX.writeFile(wb, `report-${selectedRange}-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Reports" activepage="Network" mainpage="Reports" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Keep reports synchronized to the shared dashboard range across all role pages." />

        {/* Period Selector + Export */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-600 dark:text-white/70">Period:</span>
            <span className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white">{rangeMeta.label}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={exportPDF}
              className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5 transition">
              <i className="bx bx-file-pdf text-base"></i>PDF
            </button>
            <button onClick={exportExcel}
              className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 flex items-center gap-1.5 transition">
              <i className="bx bx-spreadsheet text-base"></i>Excel
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Volume",    value: `RWF ${fmtK(totalVol)}`,       icon: "bx bx-bar-chart-alt-2", bg: "bg-indigo-50 dark:bg-indigo-500/10",  color: "text-indigo-700" },
            { label: "Transactions",    value: String(scopedTx.length),        icon: "bx bx-receipt",         bg: "bg-blue-50 dark:bg-blue-500/10",     color: "text-blue-700"   },
            { label: "Success Rate",    value: `${successPct}%`,               icon: "bx bx-check-shield",    bg: "bg-green-50 dark:bg-green-500/10",   color: "text-green-700"  },
            { label: "Failed",          value: String(failedTx.length),        icon: "bx bx-x-circle",        bg: "bg-red-50 dark:bg-red-500/10",       color: "text-red-700"    },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-xl p-4 flex items-center gap-3`}>
              <div className="w-10 h-10 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0">
                <i className={`${k.icon} text-xl ${k.color}`}></i>
              </div>
              <div>
                <p className={`text-lg font-bold leading-tight ${k.color}`}>{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-5">

          {/* Top Agents */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Top Agents by Volume</h3>
            <p className="text-xs text-gray-400 mb-4">{rangeMeta.label} · completed transactions</p>
            {topAgents.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No transactions in this period.</p>
            ) : (
              <div className="space-y-3">
                {topAgents.map((a, i) => (
                  <div key={a.id}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold w-5 text-center ${i === 0 ? "text-yellow-500" : i === 1 ? "text-gray-400" : i === 2 ? "text-amber-600" : "text-gray-400"}`}>
                          {i + 1}
                        </span>
                        <span className="text-sm font-medium text-gray-800 dark:text-white">{a.name}</span>
                        <span className="text-xs text-gray-400">{a.id}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{fmtRWF(a.vol)}</p>
                        <p className="text-xs text-gray-400">{a.count} txns</p>
                      </div>
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                      <div className="h-1.5 bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${Math.round((a.vol / maxVol) * 100)}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Type Breakdown */}
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Volume by Transaction Type</h3>
            <p className="text-xs text-gray-400 mb-4">Completed only · {rangeMeta.label}</p>
            {typeBreakdown.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No data in this period.</p>
            ) : (
              <div className="space-y-3">
                {typeBreakdown.map(([type, amt]) => {
                  const pct = Math.round((amt / totalVol) * 100) || 0;
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TX_TYPE_COLOR[type] ?? "bg-gray-100 text-gray-600"}`}>
                          {TX_TYPE_LABEL[type] ?? type}
                        </span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{fmtRWF(amt)}</span>
                          <span className="text-xs text-gray-400 ml-2">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                        <div className="h-1.5 bg-indigo-400 rounded-full transition-all" style={{ width: `${pct}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Territory breakdown — wide roles only */}
        {isWide && terBreakdown.length > 0 && (
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Territory Performance</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {terBreakdown.map(ter => (
                <div key={ter.name} className="bg-gray-50 dark:bg-bodybg rounded-xl p-4">
                  <p className="font-semibold text-gray-800 dark:text-white text-sm">{ter.name}</p>
                  <p className="text-xl font-bold text-indigo-600 mt-1">{fmtRWF(ter.vol)}</p>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <div className="bg-white dark:bg-bodybg2 rounded-lg p-2 text-center">
                      <p className="text-xs text-gray-400">Agents</p>
                      <p className="font-bold text-gray-800 dark:text-white">{ter.agentCount}</p>
                    </div>
                    <div className="bg-white dark:bg-bodybg2 rounded-lg p-2 text-center">
                      <p className="text-xs text-gray-400">Transactions</p>
                      <p className="font-bold text-gray-800 dark:text-white">{ter.txCount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Float snapshot */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Float Snapshot</h3>
              <p className="text-xs text-gray-400">{scopedAgents.length} agents · live balances</p>
            </div>
            <div className="flex gap-4">
              <div className="text-right">
                <p className="text-xs text-gray-400">Total Float</p>
                <p className="font-bold text-gray-900 dark:text-white">{fmtRWF(totalFloat)}</p>
              </div>
              {lowFloat.length > 0 && (
                <div className="text-right">
                  <p className="text-xs text-red-400">Low Float</p>
                  <p className="font-bold text-red-600">{lowFloat.length} agents</p>
                </div>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                <tr>
                  <th className={TABLE_NO_HEADER_CLASS}>#</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Agent</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Sector</th>
                  {isWide && <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Territory</th>}
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase">Float Balance</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {pagedFloatAgents.map((a, i) => {
                  const sec = state.sectors.find(s => s.id === a.sectorId);
                  const ter = state.territories.find(t => t.id === a.territoryId);
                  const isLow = a.floatBalance < 20000;
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(i, safeFloatPage, FLOAT_PAGE_SIZE)}</td>
                      <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-white">{a.name}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500">{sec?.name ?? a.sectorId}</td>
                      {isWide && <td className="px-4 py-2.5 text-xs text-gray-500">{ter?.name ?? a.territoryId}</td>}
                      <td className="px-4 py-2.5 text-right font-semibold">
                        <span className={isLow ? "text-red-600" : "text-gray-900 dark:text-white"}>{fmtRWF(a.floatBalance)}</span>
                        {isLow && <span className="ml-2 px-1.5 py-0.5 text-xs bg-red-50 text-red-600 rounded-full">LOW</span>}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.status === "active" ? "bg-green-100 text-green-700" : a.status === "inactive" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={safeFloatPage}
            totalPages={floatTotalPages}
            totalItems={sortedAgents.length}
            pageSize={FLOAT_PAGE_SIZE}
            onChange={setFloatPage}
            itemLabel="agents"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default Reports;
