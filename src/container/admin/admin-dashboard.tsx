import { FC, Fragment, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";

const AdminDashboard: FC = () => {
  const nav = useNavigate();
  const base = import.meta.env.BASE_URL;
  const { state, getNetworkFloatTotal, getLowFloatAgents, getTodayTx, getWeekTx, getMonthTx } = useDemoStore();

  const { agents, sectors, territories, transactions } = state;

  const floatTotal  = getNetworkFloatTotal();
  const lowFloat    = getLowFloatAgents(20000);
  const todayTx     = getTodayTx();
  const weekTx      = getWeekTx();
  const monthTx     = getMonthTx();

  const active    = agents.filter(a => a.status === "active").length;
  const suspended = agents.filter(a => a.status === "suspended").length;
  const inactive  = agents.filter(a => a.status === "inactive").length;

  const todayVol  = todayTx.filter(t => t.status === "completed").reduce((s,t) => s+t.amount, 0);
  const weekVol   = weekTx.filter(t => t.status === "completed").reduce((s,t) => s+t.amount, 0);
  const monthVol  = monthTx.filter(t => t.status === "completed").reduce((s,t) => s+t.amount, 0);
  const failedTx  = weekTx.filter(t => t.status === "failed").length;
  const successPct = weekTx.length ? Math.round((weekTx.filter(t=>t.status==="completed").length/weekTx.length)*100) : 0;

  /* daily volume for sparkline */
  const dailyVol = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
      buckets[d.toDateString()] = 0;
    }
    transactions.forEach(t => {
      if (t.status !== "completed") return;
      const key = new Date(t.date).toDateString();
      if (key in buckets) buckets[key] += t.amount;
    });
    return Object.entries(buckets).map(([day,vol]) => ({
      day: new Date(day).toLocaleDateString("en",{weekday:"short"}),
      vol,
    }));
  }, [transactions]);

  const maxVol = Math.max(...dailyVol.map(d=>d.vol), 1);

  /* territory breakdown */
  const territoryStats = useMemo(() => territories.map(ter => {
    const terAgents = agents.filter(a => a.territoryId === ter.id);
    const terActive = terAgents.filter(a => a.status === "active").length;
    const terFloat  = terAgents.reduce((s,a)=>s+a.floatBalance,0);
    const terVol    = weekTx.filter(t=>t.territoryId===ter.id&&t.status==="completed").reduce((s,t)=>s+t.amount,0);
    return { ...ter, total: terAgents.length, active: terActive, float: terFloat, vol: terVol };
  }), [territories, agents, weekTx]);

  /* top 5 agents by volume */
  const topAgents = useMemo(() =>
    [...agents].sort((a,b)=>b.totalVolume-a.totalVolume).slice(0,5)
  , [agents]);

  /* recent 8 transactions */
  const recentTx = transactions.slice(0,8);

  const TX_STATUS_DOT: Record<string,string> = {
    completed:"bg-green-400", pending:"bg-yellow-400", failed:"bg-red-400",
  };

  const kpis = [
    { label:"Total Agents",      value: agents.length,             sub:`${active} active`,        icon:"bx bx-group",          bg:"bg-blue-50 dark:bg-blue-500/10",      ic:"text-blue-600"    },
    { label:"Suspended",         value: suspended,                 sub:`${inactive} inactive`,    icon:"bx bx-block",           bg:"bg-red-50 dark:bg-red-500/10",        ic:"text-red-600"     },
    { label:"Low Float Alerts",  value: lowFloat.length,           sub:"Below RWF 20k",           icon:"bx bx-error-circle",    bg:"bg-yellow-50 dark:bg-yellow-500/10",  ic:"text-yellow-600"  },
    { label:"Network Float",     value: fmtRWF(floatTotal),        sub:"All agents",              icon:"bx bx-wallet-alt",      bg:"bg-purple-50 dark:bg-purple-500/10",  ic:"text-purple-600"  },
    { label:"Today Volume",      value: fmtRWF(todayVol),          sub:`${todayTx.length} txns`,  icon:"bx bx-transfer-alt",    bg:"bg-green-50 dark:bg-green-500/10",    ic:"text-green-600"   },
    { label:"Week Success Rate", value: `${successPct}%`,          sub:`${failedTx} failed`,      icon:"bx bx-check-shield",    bg:"bg-indigo-50 dark:bg-indigo-500/10",  ic:"text-indigo-600"  },
    { label:"Month Volume",      value: fmtRWF(monthVol),          sub:"30-day total",            icon:"bx bx-bar-chart-alt-2", bg:"bg-teal-50 dark:bg-teal-500/10",      ic:"text-teal-600"    },
    { label:"Sectors",           value: sectors.length,            sub:`${territories.length} territories`, icon:"bx bx-sitemap", bg:"bg-orange-50 dark:bg-orange-500/10", ic:"text-orange-600" },
  ];

  const quickActions = [
    { label:"Review KYC Queue",  path:`${base}admin/kyc`,     icon:"bx bx-id-card",         color:"text-yellow-600 bg-yellow-50 dark:bg-yellow-500/10"  },
    { label:"Fraud Alerts",      path:`${base}admin/fraud`,   icon:"bx bx-shield-x",         color:"text-red-600 bg-red-50 dark:bg-red-500/10"           },
    { label:"User Management",   path:`${base}admin/users`,   icon:"bx bx-user-pin",         color:"text-blue-600 bg-blue-50 dark:bg-blue-500/10"        },
    { label:"Float Management",  path:`${base}admin/float`,   icon:"bx bx-wallet-alt",       color:"text-purple-600 bg-purple-50 dark:bg-purple-500/10"  },
    { label:"Loan Management",   path:`${base}admin/loans`,   icon:"bx bx-money",            color:"text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10"},
    { label:"Audit Log",         path:`${base}admin/audit`,   icon:"bx bx-file-find",        color:"text-gray-600 bg-gray-50 dark:bg-zinc-700"           },
  ];

  return (
    <Fragment>
      <Pageheader currentpage="Dashboard" activepage="System" mainpage="Dashboard" />

      <div className="space-y-6">

        {/* ── KPIs ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          {kpis.map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
              <div className={`w-8 h-8 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-2 ${k.ic}`}>
                <i className={`${k.icon} text-base`}></i>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
              <p className="text-xs font-medium text-gray-700 dark:text-white/70 mt-0.5">{k.label}</p>
              <p className="text-xs text-gray-400 dark:text-white/40">{k.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Daily volume bar chart ── */}
          <div className="lg:col-span-2 bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Daily Volume — Last 7 Days</h3>
              <span className="text-xs text-gray-400">{fmtRWF(weekVol)} total</span>
            </div>
            <div className="flex items-end gap-2 h-36">
              {dailyVol.map(d => (
                <div key={d.day} className="flex flex-col items-center gap-1 flex-1">
                  <span className="text-xs text-gray-500 dark:text-white/60 font-medium">{d.vol > 0 ? fmtRWF(d.vol).replace("RWF ","").replace(",000","k") : ""}</span>
                  <div
                    className="w-full bg-indigo-500 dark:bg-indigo-600 rounded-t-md transition-all hover:bg-indigo-600"
                    style={{ height:`${Math.max((d.vol/maxVol)*100,2)}%`, minHeight:"4px" }}
                    title={fmtRWF(d.vol)}
                  />
                  <span className="text-xs text-gray-400">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Agent status donut ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Agent Status</h3>
            <div className="space-y-3">
              {[
                { label:"Active",    count:active,    pct:Math.round(active/agents.length*100),    bar:"bg-green-500"  },
                { label:"Inactive",  count:inactive,  pct:Math.round(inactive/agents.length*100),  bar:"bg-yellow-400" },
                { label:"Suspended", count:suspended, pct:Math.round(suspended/agents.length*100), bar:"bg-red-500"    },
              ].map(s => (
                <div key={s.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-white/70 font-medium">{s.label}</span>
                    <span className="text-gray-500 dark:text-white/50">{s.count} ({s.pct}%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-2">
                    <div className={`${s.bar} h-2 rounded-full`} style={{width:`${s.pct}%`}} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-defaultborder/10 grid grid-cols-2 gap-3">
              <button onClick={()=>nav(`${base}admin/users`)} className="px-3 py-2 bg-red-50 dark:bg-red-500/10 text-red-600 text-xs font-semibold rounded-xl hover:bg-red-100 transition">
                View Suspended
              </button>
              <button onClick={()=>nav(`${base}admin/users`)} className="px-3 py-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 text-xs font-semibold rounded-xl hover:bg-indigo-100 transition">
                All Users
              </button>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Territory breakdown ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Territory Breakdown</h3>
            <div className="space-y-4">
              {territoryStats.map(t => (
                <div key={t.id} className="border border-gray-100 dark:border-defaultborder/10 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-sm text-gray-800 dark:text-white">{t.name}</p>
                    <span className="text-xs text-gray-400">{t.active}/{t.total} active</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-gray-400">Float</p>
                      <p className="font-semibold text-gray-700 dark:text-white/80">{fmtRWF(t.float)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Week Vol.</p>
                      <p className="font-semibold text-indigo-600">{fmtRWF(t.vol)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Top agents ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Top Agents by Volume</h3>
            <div className="space-y-3">
              {topAgents.map((a,i) => {
                const sec = sectors.find(s=>s.id===a.sectorId);
                return (
                  <div key={a.id} className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-600 flex-shrink-0">{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                        <p className="text-xs text-gray-500 dark:text-white/50 ml-2 whitespace-nowrap">{fmtRWF(a.totalVolume)}</p>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-1.5 mt-1">
                        <div className="bg-indigo-500 h-1.5 rounded-full" style={{width:`${(a.totalVolume/topAgents[0].totalVolume)*100}%`}} />
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{sec?.name} · {a.txCount} txns</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Recent transactions ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
              <button onClick={()=>nav(`${base}admin/reports`)} className="text-xs text-indigo-600 hover:underline">View all</button>
            </div>
            <div className="space-y-3">
              {recentTx.map(t => (
                <div key={t.id} className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${TX_STATUS_DOT[t.status]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 dark:text-white font-medium truncate">{t.agentName}</p>
                    <p className="text-xs text-gray-400">{t.type.replace("_"," ")} · {fmtRWF(t.amount)}</p>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(t.date).toLocaleDateString("en",{month:"short",day:"numeric"})}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Quick actions + Low float ── */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {quickActions.map(l => (
                <button
                  key={l.label}
                  onClick={()=>nav(l.path)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl transition hover:opacity-80 ${l.color}`}
                >
                  <i className={`${l.icon} text-2xl`}></i>
                  <span className="text-xs font-medium text-center leading-tight">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Low Float Agents</h3>
              <span className="text-xs text-red-600 font-semibold bg-red-50 dark:bg-red-500/10 px-2 py-0.5 rounded-full">{lowFloat.length} alerts</span>
            </div>
            {lowFloat.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-gray-400">
                <i className="bx bx-check-circle text-4xl mb-2 text-green-400"></i>
                <p className="text-sm">All agents have adequate float</p>
              </div>
            ) : (
              <div className="space-y-2">
                {lowFloat.slice(0,6).map(a => (
                  <div key={a.id} className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-defaultborder/5 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800 dark:text-white">{a.name}</p>
                      <p className="text-xs text-gray-400">{a.id}</p>
                    </div>
                    <span className={`text-sm font-bold ${a.floatBalance === 0 ? "text-red-600" : "text-orange-500"}`}>{fmtRWF(a.floatBalance)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AdminDashboard;
