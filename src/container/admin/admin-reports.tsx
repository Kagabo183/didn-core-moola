/**
 * ADMIN — SYSTEM REPORTS
 *
 * Network-wide financial reports for admin. Shared with master_agent.
 */
import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

const fmtRWF = (n: number) => `RWF ${n.toLocaleString()}`;

type Period = "today" | "7d" | "30d";

const PERIOD_MULTIPLIERS: Record<Period, number> = { today: 1, "7d": 7, "30d": 30 };

const BASE = {
  totalVolume:   4_120_000,
  cashIn:        2_280_000,
  cashOut:       1_840_000,
  agentCount:    342,
  txnCount:      1248,
  successRate:   96.2,
};

const AGENT_RANKING = [
  { rank:1, name:"Carol Uwera",          id:"AGT-003", volume:420000, txns:189, success:98.4 },
  { rank:2, name:"Grace Mukasine",       id:"AGT-007", volume:384000, txns:175, success:97.1 },
  { rank:3, name:"Patrick Habimana",     id:"AGT-015", volume:310000, txns:142, success:95.8 },
  { rank:4, name:"Isabelle Murekatete",  id:"AGT-009", volume:295000, txns:135, success:99.2 },
  { rank:5, name:"Jean Bosco Niyonzima", id:"AGT-011", volume:270000, txns:128, success:94.5 },
];

const DAILY_DATA = [
  { day:"Mon", vol:3200000 },
  { day:"Tue", vol:4100000 },
  { day:"Wed", vol:3750000 },
  { day:"Thu", vol:4500000 },
  { day:"Fri", vol:5100000 },
  { day:"Sat", vol:2800000 },
  { day:"Sun", vol:2100000 },
];

const AdminReports: FC = () => {
  const [period, setPeriod] = useState<Period>("7d");

  const m   = PERIOD_MULTIPLIERS[period];
  const kpis = useMemo(() => ({
    totalVolume: BASE.totalVolume * m,
    cashIn:      BASE.cashIn      * m,
    cashOut:     BASE.cashOut     * m,
    txnCount:    BASE.txnCount    * m,
    successRate: BASE.successRate,
  }), [m]);

  const maxVol = Math.max(...DAILY_DATA.map(d => d.vol));

  return (
    <Fragment>
      <Pageheader currentpage="Reports" activepage="Finance" mainpage="Reports" />

      <div className="p-4 md:p-6 space-y-6">

        {/* Period selector */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white">System-Wide Report</h2>
          <div className="flex gap-1 bg-gray-100 dark:bg-zinc-800 rounded-xl p-1">
            {(["today","7d","30d"] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${period === p ? "bg-white dark:bg-zinc-700 text-blue-600 shadow-sm" : "text-gray-500 dark:text-zinc-400"}`}>
                {p === "today" ? "Today" : p === "7d" ? "7 Days" : "30 Days"}
              </button>
            ))}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label:"Total Volume",  value: fmtRWF(kpis.totalVolume), icon:"bx bx-transfer-alt",   bg:"bg-blue-50 dark:bg-blue-500/10",    ic:"text-blue-600"   },
            { label:"Cash In",       value: fmtRWF(kpis.cashIn),      icon:"bx bx-log-in-circle",  bg:"bg-green-50 dark:bg-green-500/10",  ic:"text-green-600"  },
            { label:"Cash Out",      value: fmtRWF(kpis.cashOut),     icon:"bx bx-log-out-circle", bg:"bg-red-50 dark:bg-red-500/10",      ic:"text-red-600"    },
            { label:"Transactions",  value: kpis.txnCount.toLocaleString(), icon:"bx bx-list-ul", bg:"bg-purple-50 dark:bg-purple-500/10",ic:"text-purple-600" },
            { label:"Success Rate",  value: `${kpis.successRate}%`,   icon:"bx bx-check-shield",   bg:"bg-emerald-50 dark:bg-emerald-500/10",ic:"text-emerald-600"},
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
              <div className={`w-8 h-8 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-3 ${k.ic}`}>
                <i className={`${k.icon} text-base`}></i>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
              <p className="text-xs text-gray-500 dark:text-white/50 mt-0.5">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">

          {/* Bar chart */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Daily Volume (7 days)</h3>
            <div className="flex items-end gap-3 h-32">
              {DAILY_DATA.map(d => (
                <div key={d.day} className="flex flex-col items-center gap-1 flex-1">
                  <div
                    className="w-full bg-blue-500 dark:bg-blue-600 rounded-t-md transition-all hover:bg-blue-600 dark:hover:bg-blue-500"
                    style={{ height: `${Math.round((d.vol / maxVol) * 100)}%`, minHeight: "4px" }}
                    title={fmtRWF(d.vol)}
                  ></div>
                  <span className="text-xs text-gray-400 dark:text-zinc-500">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top agents */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Top Agents by Volume</h3>
            <div className="space-y-3">
              {AGENT_RANKING.map(a => (
                <div key={a.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 dark:text-zinc-500 w-4 text-center">{a.rank}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 ml-2 whitespace-nowrap">{fmtRWF(a.volume)}</p>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-zinc-700 rounded-full h-1.5">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${(a.volume / AGENT_RANKING[0].volume) * 100}%` }}></div>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{a.txns} txns · {a.success}% success</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AdminReports;
