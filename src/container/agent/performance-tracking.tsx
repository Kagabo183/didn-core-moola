/**
 * AGENT NETWORK — PERFORMANCE TRACKING
 * Purpose: Monitor agent productivity, rank the network, surface under-
 * performers and detect at-risk agents automatically.
 *
 * API hooks (wire when ready):
 *   GET /api/v1/agent/performance/summary
 *   GET /api/v1/agent/performance/rankings
 *   GET /api/v1/agent/performance/dormant
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

type Period = "today" | "week" | "month" | "quarter";

interface PerfRow {
  rank:         number;
  id:           string;
  name:         string;
  type:         "master" | "sub" | "corporate";
  score:        number;
  txnCount:     number;
  volume:       number;
  floatUtil:    number;
  lastTxn:      string;
  daysInactive: number;
}

const DEMO_RANKINGS: PerfRow[] = [
  { rank:1,  id:"AGT-0001", name:"Jean Bosco Niyonzima",  type:"master",    score:94, txnCount:147, volume:7400000, floatUtil:88, lastTxn:"Today",      daysInactive:0  },
  { rank:2,  id:"AGT-0019", name:"Solange Ingabire",       type:"sub",       score:87, txnCount:112, volume:5600000, floatUtil:74, lastTxn:"Today",      daysInactive:0  },
  { rank:3,  id:"AGT-0041", name:"Amina Ndahayo",          type:"sub",       score:82, txnCount:98,  volume:4900000, floatUtil:71, lastTxn:"Yesterday",  daysInactive:1  },
  { rank:4,  id:"AGT-0002", name:"Marie Claire Uwase",     type:"sub",       score:79, txnCount:91,  volume:4550000, floatUtil:65, lastTxn:"Yesterday",  daysInactive:1  },
  { rank:5,  id:"AGT-0005", name:"Eric Ndayishimiye",      type:"corporate", score:62, txnCount:70,  volume:3500000, floatUtil:55, lastTxn:"3 days ago", daysInactive:3  },
  { rank:6,  id:"AGT-0055", name:"Beata Uwimana",          type:"sub",       score:48, txnCount:41,  volume:2050000, floatUtil:40, lastTxn:"5 days ago", daysInactive:5  },
  { rank:7,  id:"AGT-0073", name:"Patrice Nsabimana",      type:"sub",       score:35, txnCount:12,  volume:600000,  floatUtil:22, lastTxn:"8 days ago", daysInactive:8  },
  { rank:8,  id:"AGT-0004", name:"Solange Ingabire #2",    type:"sub",       score:21, txnCount:5,   volume:250000,  floatUtil:10, lastTxn:"12 days ago",daysInactive:12 },
  { rank:9,  id:"AGT-0031", name:"Claude Ntaganda",        type:"sub",       score:8,  txnCount:0,   volume:0,       floatUtil:0,  lastTxn:"15 days ago",daysInactive:15 },
  { rank:10, id:"AGT-0087", name:"Robert Hakizimana",      type:"sub",       score:5,  txnCount:0,   volume:0,       floatUtil:0,  lastTxn:"21 days ago",daysInactive:21 },
];

const RANK_MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
const NETWORK_MAX_VOLUME = Math.max(...DEMO_RANKINGS.map(a => a.volume));

const fmt = (n: number) =>
  n >= 1_000_000 ? `RWF ${(n / 1_000_000).toFixed(1)}M` : `RWF ${n.toLocaleString()}`;

const scoreColor = (s: number) =>
  s >= 80 ? "text-green-600" : s >= 50 ? "text-yellow-600" : s >= 30 ? "text-orange-600" : "text-red-600";

const scoreBarColor = (s: number) =>
  s >= 80 ? "bg-green-500" : s >= 50 ? "bg-yellow-400" : s >= 30 ? "bg-orange-500" : "bg-red-500";

const volBarColor = (v: number) => {
  const pct = (v / NETWORK_MAX_VOLUME) * 100;
  return pct > 60 ? "bg-blue-600" : pct > 30 ? "bg-blue-400" : "bg-blue-300";
};

const PerformanceTracking: FC = () => {
  const [period,     setPeriod]     = useState<Period>("month");
  const [showAtRisk, setShowAtRisk] = useState(false);

  const visible = showAtRisk
    ? DEMO_RANKINGS.filter(a => a.daysInactive >= 7 || a.score < 40)
    : DEMO_RANKINGS;

  const dormantCount  = DEMO_RANKINGS.filter(a => a.daysInactive >= 7).length;
  const atRiskCount   = DEMO_RANKINGS.filter(a => a.score < 40 && a.daysInactive < 7).length;
  const topPerformer  = DEMO_RANKINGS[0];
  const avgScore      = Math.round(DEMO_RANKINGS.reduce((s, a) => s + a.score, 0) / DEMO_RANKINGS.length);
  const totalVolume   = DEMO_RANKINGS.reduce((s, a) => s + a.volume, 0);

  return (
    <Fragment>
      <Pageheader currentpage="Performance Tracking" activepage="Agent Network" mainpage="Performance" />

      <div className="space-y-5">

        {/* ── Period selector ── */}
        <div className="flex gap-1.5 flex-wrap">
          {(["today","week","month","quarter"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-5 py-2 rounded-[9px] text-sm font-semibold transition capitalize ${
                period === p
                  ? "fk-btn-primary"
                  : "bg-white dark:bg-zinc-900 border border-[#E5E7EB] dark:border-zinc-700 text-[#6B7280] hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {p === "today" ? "Today" : p === "week" ? "This Week" : p === "month" ? "This Month" : "This Quarter"}
            </button>
          ))}
        </div>

        {/* ── KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: "Network TXN Volume", value: fmt(totalVolume),                        sub: `across ${DEMO_RANKINGS.length} agents`, icon: "bx bx-bar-chart-alt-2", iconBg: "bg-blue-100 text-blue-600",   trend: "+12%", up: true  },
            { label: "Avg Performance",    value: `${avgScore}/100`,                       sub: "network average score",                  icon: "bx bx-trending-up",     iconBg: "bg-green-100 text-green-600",  trend: "+3",   up: true  },
            { label: "Top Performer",      value: topPerformer.name.split(" ")[0],         sub: `Score: ${topPerformer.score} · ${topPerformer.txnCount} TXNs`, icon: "bx bx-trophy", iconBg: "bg-yellow-100 text-yellow-600", trend: "+5", up: true },
            { label: "At-Risk Agents",     value: String(dormantCount + atRiskCount),      sub: `${dormantCount} dormant + ${atRiskCount} low score`, icon: "bx bx-error-alt", iconBg: "bg-red-100 text-red-600", trend: "-1", up: true },
          ].map(c => (
            <div key={c.label} className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.iconBg}`}>
                  <i className={`${c.icon} text-xl`}></i>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${c.up ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}>
                  {c.up ? "▲" : "▼"} {c.trend}
                </span>
              </div>
              <p className="text-[22px] font-bold text-[#111827] dark:text-white leading-tight truncate">{c.value}</p>
              <p className="text-sm font-medium text-[#374151] dark:text-zinc-300 mt-1">{c.label}</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5 leading-tight">{c.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Score distribution chart ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <p className="fk-section-title mb-5">Top 10 Agent Score Distribution</p>
          <div className="space-y-3.5">
            {DEMO_RANKINGS.slice(0, 10).map(a => (
              <div key={a.id} className="flex items-center gap-3">
                <span className="text-sm w-6 text-right flex-shrink-0 font-semibold text-[#374151]">
                  {RANK_MEDALS[a.rank] ?? `#${a.rank}`}
                </span>
                <span className="text-xs font-medium text-[#374151] dark:text-zinc-300 w-32 truncate flex-shrink-0">
                  {a.name.split(" ")[0]} {a.name.split(" ")[1]}
                </span>
                <div className="flex-1 fk-progress-track h-2.5 overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${scoreBarColor(a.score)}`}
                    style={{ width: `${a.score}%` }}
                  />
                </div>
                <span className={`text-xs font-bold w-8 text-right flex-shrink-0 ${scoreColor(a.score)}`}>{a.score}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Leaderboard table ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <div className="flex flex-wrap gap-3 justify-between items-center p-5 border-b border-[#F5F5F5] dark:border-zinc-700">
            <div className="flex gap-1.5">
              <button
                onClick={() => setShowAtRisk(false)}
                className={`px-4 py-1.5 rounded-[8px] text-sm font-medium transition ${
                  !showAtRisk ? "fk-tab-active" : "fk-tab-inactive"
                }`}
              >
                All Agents
              </button>
              <button
                onClick={() => setShowAtRisk(true)}
                className={`px-4 py-1.5 rounded-[8px] text-sm font-medium transition flex items-center gap-1.5 ${
                  showAtRisk
                    ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-[0_2px_8px_rgba(220,38,38,0.22)]"
                    : "fk-tab-inactive"
                }`}
              >
                At Risk / Dormant
                {(dormantCount + atRiskCount) > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${showAtRisk ? "bg-white/20" : "bg-red-100 text-red-600"}`}>
                    {dormantCount + atRiskCount}
                  </span>
                )}
              </button>
            </div>
            <button className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-[9px] px-4 py-1.5 text-sm font-semibold hover:from-green-600 hover:to-green-700 transition shadow-[0_2px_8px_rgba(22,163,74,0.22)] flex items-center gap-1.5">
              <i className="bx bx-download"></i> Export
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="fk-table min-w-full">
              <thead>
                <tr>
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Rank","Agent","Type","Score","TXN Count","Volume","Vol Bar","Float Util","Last TXN","Flags"].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={11}>
                      <div className="text-center py-16 text-[#9CA3AF]">
                        <i className="bx bx-inbox text-5xl mb-3 block"></i>
                        <p className="text-sm">No records found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visible.map((a, index) => {
                    const isDormant  = a.daysInactive >= 7;
                    const isAtRisk   = a.score < 40 && !isDormant;
                    const isTop      = a.rank === 1;
                    const volPct     = NETWORK_MAX_VOLUME > 0 ? (a.volume / NETWORK_MAX_VOLUME) * 100 : 0;
                    return (
                      <tr
                        key={a.id}
                        className={
                          isTop     ? "bg-yellow-50/60 dark:bg-yellow-900/10" :
                          isDormant ? "bg-red-50/60 dark:bg-red-900/10"       :
                          isAtRisk  ? "bg-orange-50/60 dark:bg-orange-900/10" : ""
                        }
                      >
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                        <td className="font-bold text-[#374151]">
                          {RANK_MEDALS[a.rank] ?? `#${a.rank}`}
                        </td>
                        <td className="whitespace-nowrap">
                          <p className="text-sm font-semibold text-[#111827] dark:text-zinc-200">{a.name}</p>
                          <p className="text-xs text-[#9CA3AF]">{a.id}</p>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className={`fk-badge capitalize ${
                            a.type === "master"    ? "fk-badge-purple" :
                            a.type === "corporate" ? "fk-badge-info"   :
                            "fk-badge-neutral"
                          }`}>{a.type}</span>
                        </td>
                        <td className="whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-16 fk-progress-track rounded-full h-1.5 overflow-hidden">
                              <div className={`h-1.5 rounded-full ${scoreBarColor(a.score)}`} style={{ width: `${a.score}%` }} />
                            </div>
                            <span className={`text-xs font-bold ${scoreColor(a.score)}`}>{a.score}</span>
                          </div>
                        </td>
                        <td className="font-semibold text-[#374151] dark:text-zinc-200">{a.txnCount.toLocaleString()}</td>
                        <td className="text-[#374151] dark:text-zinc-300 whitespace-nowrap">{fmt(a.volume)}</td>
                        <td className="whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <div className="w-20 fk-progress-track rounded-full h-2 overflow-hidden">
                              <div className={`h-2 rounded-full transition-all duration-700 ${volBarColor(a.volume)}`} style={{ width: `${volPct}%` }} />
                            </div>
                            <span className="text-xs text-[#9CA3AF]">{Math.round(volPct)}%</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <div className="w-12 fk-progress-track rounded-full h-1.5 overflow-hidden">
                              <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${a.floatUtil}%` }} />
                            </div>
                            <span className="text-xs text-[#9CA3AF]">{a.floatUtil}%</span>
                          </div>
                        </td>
                        <td className="text-[#9CA3AF] whitespace-nowrap">{a.lastTxn}</td>
                        <td className="whitespace-nowrap">
                          {isDormant  && <span className="fk-badge fk-badge-danger">Dormant</span>}
                          {isAtRisk   && <span className="fk-badge fk-badge-warning">At Risk</span>}
                          {isTop      && <span className="fk-badge fk-badge-warning" style={{background:"#FEFCE8",color:"#92400E"}}>Top Agent</span>}
                          {!isDormant && !isAtRisk && !isTop && <span className="text-xs text-[#9CA3AF]">—</span>}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-[#F5F5F5] dark:border-zinc-700 text-xs text-[#9CA3AF] font-mono">
            Showing {visible.length} agents · GET /api/v1/agent/performance/rankings
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default PerformanceTracking;
