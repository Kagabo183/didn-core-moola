/**
 * PERFORMANCE TRACKING
 * Real agent rankings from demoStore — no hardcoded data.
 * Accessible by: ANM, TC, SC, Super Admin.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";
import { useDemoStore, fmtRWF, fmtK, DemoAgent } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

// ─── Score computation ────────────────────────────────────────────────────────

const scoreAgent = (agent: DemoAgent, txCount: number, weekVol: number, networkMaxVol: number) => {
  const floatScore  = Math.min(30, Math.round((agent.floatBalance / 200000) * 30));
  const txScore     = Math.min(25, Math.round((txCount / 50) * 25));
  const volScore    = Math.min(25, Math.round((weekVol / Math.max(networkMaxVol, 1)) * 25));
  const statusScore = agent.status === "active" ? 20 : agent.status === "inactive" ? 5 : 0;
  return floatScore + txScore + volScore + statusScore;
};

const scoreColor = (s: number) =>
  s >= 70 ? "text-green-600" : s >= 45 ? "text-yellow-600" : s >= 25 ? "text-orange-600" : "text-red-600";

const scoreBarColor = (s: number) =>
  s >= 70 ? "bg-green-500" : s >= 45 ? "bg-yellow-400" : s >= 25 ? "bg-orange-500" : "bg-red-500";

const scoreLabel = (s: number) =>
  s >= 70 ? "Excellent" : s >= 45 ? "Good" : s >= 25 ? "Average" : "At Risk";

const MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

// ─── Component ────────────────────────────────────────────────────────────────

const PerformanceTracking: FC = () => {
  const { user } = useAuth();
  const role = user?.role ?? "agent_network_manager";
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const {
    state,
    getAgentsBySector, getAgentsByTerritory,
  } = useDemoStore();

  const [search, setSearch] = useState("");
  const [statusFlt, setStatusFlt] = useState("all");

  // ── Role-scoped agent pool ───────────────────────────────────────────────
  const scopedAgents = useMemo(() => {
    if (role === "sector_champion")        return getAgentsBySector(user?.sectorId ?? "SEC-01");
    if (role === "territory_coordinator")  return getAgentsByTerritory(user?.territoryId ?? "TER-01");
    return state.agents;
  }, [role, user, state.agents, getAgentsBySector, getAgentsByTerritory]);

  // ── Shared-range transactions for scoring ───────────────────────────────
  const weekTx = useMemo(
    () => filterByAdminRange(state.transactions, selectedRange, (transaction) => transaction.date),
    [selectedRange, state.transactions],
  );

  // ── Per-agent week volume ────────────────────────────────────────────────
  const agentWeekVol = useMemo(() => {
    const map: Record<string, number> = {};
    weekTx.filter(t => t.status === "completed").forEach(t => {
      map[t.agentId] = (map[t.agentId] ?? 0) + t.amount;
    });
    return map;
  }, [weekTx]);

  // ── Per-agent tx count (total) ───────────────────────────────────────────
  const agentTxCount = useMemo(() => {
    const map: Record<string, number> = {};
    weekTx.forEach(t => { map[t.agentId] = (map[t.agentId] ?? 0) + 1; });
    return map;
  }, [weekTx]);

  const networkMaxVol = Math.max(...scopedAgents.map(a => agentWeekVol[a.id] ?? 0), 1);

  // ── Ranked list ──────────────────────────────────────────────────────────
  const ranked = useMemo(() =>
    scopedAgents
      .map(a => ({
        ...a,
        weekVol:  agentWeekVol[a.id] ?? 0,
        txCount:  agentTxCount[a.id] ?? a.txCount,
        score:    scoreAgent(a, agentTxCount[a.id] ?? 0, agentWeekVol[a.id] ?? 0, networkMaxVol),
      }))
      .sort((a, b) => b.score - a.score)
  , [scopedAgents, agentWeekVol, agentTxCount, networkMaxVol]);

  // ── Filters ──────────────────────────────────────────────────────────────
  const visible = ranked.filter(a =>
    (statusFlt === "all" || a.status === statusFlt) &&
    (!search || a.name.toLowerCase().includes(search.toLowerCase()) || a.id.toLowerCase().includes(search.toLowerCase()))
  );
  const RANK_PAGE_SIZE  = 20;
  const [rankPage, setRankPage] = useState(1);
  const rankTotalPages  = Math.max(1, Math.ceil(visible.length / RANK_PAGE_SIZE));
  const safeRankPage    = Math.min(rankPage, rankTotalPages);
  const pagedRanked     = visible.slice((safeRankPage - 1) * RANK_PAGE_SIZE, safeRankPage * RANK_PAGE_SIZE);
  // ── Summary stats ────────────────────────────────────────────────────────
  const avgScore    = ranked.length ? Math.round(ranked.reduce((s, a) => s + a.score, 0) / ranked.length) : 0;
  const excellent   = ranked.filter(a => a.score >= 70).length;
  const atRisk      = ranked.filter(a => a.score < 25).length;
  const totalWeekVol= ranked.reduce((s, a) => s + a.weekVol, 0);

  // ── Export PDF ───────────────────────────────────────────────────────────
  const exportPDF = () => {
    const doc = new jsPDF();
    const pw  = doc.internal.pageSize.getWidth();

    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pw, 36, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15); doc.setFont("helvetica", "bold");
    doc.text("MoolaCore — Performance Report", 14, 14);
    doc.setFontSize(9); doc.setFont("helvetica", "normal");
    doc.text(`By: ${user?.name ?? "—"} (${role.replace(/_/g, " ")})  |  Generated: ${new Date().toLocaleString()}`, 14, 24);
    doc.text(`Agents Scored: ${ranked.length}  |  Avg Score: ${avgScore}  |  Excellent: ${excellent}  |  At Risk: ${atRisk}`, 14, 32);

    doc.setTextColor(30, 30, 30);
    let y = 48;

    doc.setFillColor(99, 102, 241);
    doc.setTextColor(255, 255, 255);
    doc.rect(14, y, pw - 28, 8, "F");
    doc.setFontSize(8); doc.setFont("helvetica", "bold");
    doc.text("Rank",  16,  y + 5.5);
    doc.text("Agent", 30,  y + 5.5);
    doc.text("Score", 110, y + 5.5);
    doc.text("Rating",130, y + 5.5);
    doc.text("Week Vol", 158, y + 5.5);
    doc.text("Status",   195, y + 5.5);
    y += 10;

    doc.setTextColor(30, 30, 30); doc.setFont("helvetica", "normal");
    visible.forEach((a, i) => {
      if (y > 272) { doc.addPage(); y = 20; }
      if (i % 2 === 0) { doc.setFillColor(248, 250, 252); doc.rect(14, y - 1, pw - 28, 7, "F"); }
      doc.text(String(i + 1),            16,  y + 4.5);
      doc.text(a.name.substring(0, 28),  30,  y + 4.5);
      doc.text(String(a.score),          110, y + 4.5);
      doc.text(scoreLabel(a.score),      130, y + 4.5);
      doc.text(fmtRWF(a.weekVol),        158, y + 4.5);
      doc.text(a.status,                 195, y + 4.5);
      y += 7;
    });

    doc.save(`performance-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // ── Export Excel ─────────────────────────────────────────────────────────
  const exportExcel = () => {
    const rows = visible.map((a, i) => ({
      "Rank":           i + 1,
      "Agent ID":       a.id,
      "Name":           a.name,
      "Sector":         state.sectors.find(s => s.id === a.sectorId)?.name ?? "",
      "Territory":      state.territories.find(t => t.id === a.territoryId)?.name ?? "",
      "Status":         a.status,
      "Performance Score": a.score,
      "Rating":         scoreLabel(a.score),
      "Week Volume":    a.weekVol,
      "Total Volume":   a.totalVolume,
      "Total Tx Count": a.txCount,
      "Float Balance":  a.floatBalance,
      "Last Active":    a.lastActive,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Rankings");
    XLSX.writeFile(wb, `performance-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Performance Tracking" activepage="Network" mainpage="Performance" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Rank and score agent performance within the shared selected date range." />

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: `${rangeMeta.shortLabel} Agents`, value: String(ranked.length), icon: "bx bx-group", bg: "bg-indigo-50 dark:bg-indigo-500/10", color: "text-indigo-700" },
            { label: "Avg Score",       value: `${avgScore}/100`,       icon: "bx bx-star",           bg: "bg-blue-50 dark:bg-blue-500/10",     color: "text-blue-700"   },
            { label: "Excellent (≥70)", value: String(excellent),       icon: "bx bx-check-shield",   bg: "bg-green-50 dark:bg-green-500/10",   color: "text-green-700"  },
            { label: "At Risk (<25)",   value: String(atRisk),          icon: "bx bx-error-circle",   bg: "bg-red-50 dark:bg-red-500/10",       color: "text-red-700"    },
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

        {/* Controls */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[160px]">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search agent name or ID…"
              className="w-full border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none" />
          </div>
          <select value={statusFlt} onChange={e => setStatusFlt(e.target.value)}
            className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 outline-none">
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <div className="ml-auto flex gap-2">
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

        {/* Week Volume Summary */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-xl p-5 text-white flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-white/70 uppercase tracking-wide">{rangeMeta.shortLabel} Volume</p>
            <p className="text-3xl font-extrabold mt-0.5">{fmtRWF(totalWeekVol)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/70">Ranked agents</p>
            <p className="text-2xl font-bold">{ranked.length}</p>
          </div>
        </div>

        {/* Rankings table */}
        <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-defaultborder/10 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 dark:text-white">Agent Rankings</h3>
            <p className="text-xs text-gray-400">{visible.length} agents shown</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                <tr>
                  <th className={TABLE_NO_HEADER_CLASS}>Rank</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Agent</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Sector</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Score</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Rating</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Week Vol</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Float</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {pagedRanked.map((a, i) => {
                  const sec = state.sectors.find(s => s.id === a.sectorId);
                  return (
                    <tr key={a.id} className={`hover:bg-gray-50 dark:hover:bg-bodybg transition-colors ${i < 3 ? "bg-amber-50/30 dark:bg-amber-500/5" : ""}`}>
                      <td className={TABLE_NO_CELL_CLASS}>
                        <span className="text-base">{MEDALS[safeRankPage === 1 ? i + 1 : (safeRankPage - 1) * RANK_PAGE_SIZE + i + 1] ?? String((safeRankPage - 1) * RANK_PAGE_SIZE + i + 1)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800 dark:text-white">{a.name}</p>
                        <p className="text-xs text-gray-400 font-mono">{a.id}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{sec?.name ?? a.sectorId}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.status === "active" ? "bg-green-100 text-green-700" : a.status === "inactive" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold text-sm ${scoreColor(a.score)}`}>{a.score}</span>
                          <div className="flex-1 h-1.5 bg-gray-100 dark:bg-bodybg rounded-full min-w-[60px]">
                            <div className={`h-1.5 rounded-full ${scoreBarColor(a.score)}`} style={{ width: `${a.score}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold ${scoreColor(a.score)}`}>{scoreLabel(a.score)}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800 dark:text-white">{fmtRWF(a.weekVol)}</td>
                      <td className={`px-4 py-3 text-right font-semibold ${a.floatBalance < 20000 ? "text-red-600" : "text-gray-800 dark:text-white"}`}>
                        {fmtRWF(a.floatBalance)}
                        {a.floatBalance < 20000 && <span className="ml-1 text-xs">⚠</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{a.lastActive}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={safeRankPage}
            totalPages={rankTotalPages}
            totalItems={visible.length}
            pageSize={RANK_PAGE_SIZE}
            onChange={setRankPage}
            itemLabel="agents"
          />
        </div>

        {/* At-risk panel */}
        {atRisk > 0 && (
          <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-5">
            <h3 className="font-semibold text-red-700 dark:text-red-400 mb-3 flex items-center gap-2">
              <i className="bx bx-error-circle"></i> At-Risk Agents (Score &lt; 25)
            </h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ranked.filter(a => a.score < 25).map(a => (
                <div key={a.id} className="bg-white dark:bg-bodybg2 rounded-xl p-3">
                  <p className="font-semibold text-gray-800 dark:text-white text-sm">{a.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{a.id}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${a.status === "active" ? "bg-green-100 text-green-700" : a.status === "inactive" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                      {a.status}
                    </span>
                    <span className="text-xs text-red-600 font-semibold">Score: {a.score}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Last active: {a.lastActive}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default PerformanceTracking;
