import { FC, Fragment, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { AdminDateRangeBar, getRangeMeta, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

const RECENT_TX_PAGE_SIZE = 6;
const LOW_FLOAT_PAGE_SIZE = 6;

const AdminDashboard: FC = () => {
  const nav = useNavigate();
  const base = import.meta.env.BASE_URL;
  const { selectedRange } = useAdminDateRange();
  const { state } = useDemoStore();
  const [recentSearch, setRecentSearch] = useState("");
  const [recentPage, setRecentPage] = useState(1);
  const [lowFloatSearch, setLowFloatSearch] = useState("");
  const [lowFloatPage, setLowFloatPage] = useState(1);

  const { agents, sectors, territories, transactions } = state;

  const rangeMeta = useMemo(() => {
    const meta = getRangeMeta(selectedRange);
    if (selectedRange === "daily") return { ...meta, chartTitle: "Hourly Volume", territoryLabel: "Today Vol." };
    if (selectedRange === "weekly") return { ...meta, chartTitle: "Daily Volume", territoryLabel: "Week Vol." };
    if (selectedRange === "monthly") return { ...meta, chartTitle: "Daily Volume", territoryLabel: "Month Vol." };
    if (selectedRange === "quarterly") return { ...meta, chartTitle: "Weekly Volume", territoryLabel: "Quarter Vol." };
    return { ...meta, chartTitle: "Monthly Volume", territoryLabel: "Year Vol." };
  }, [selectedRange]);

  const filteredTx = useMemo(() => {
    const now = new Date();
    const start = new Date(now);

    if (selectedRange === "daily") {
      start.setHours(0, 0, 0, 0);
    } else if (selectedRange === "weekly") {
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (selectedRange === "monthly") {
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    } else if (selectedRange === "quarterly") {
      start.setDate(start.getDate() - 89);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setMonth(start.getMonth() - 11, 1);
      start.setHours(0, 0, 0, 0);
    }

    return transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= start && transactionDate <= now;
    });
  }, [selectedRange, transactions]);

  const completedTx = useMemo(() => filteredTx.filter((transaction) => transaction.status === "completed"), [filteredTx]);
  const failedTx = filteredTx.filter((transaction) => transaction.status === "failed").length;
  const selectedVolume = completedTx.reduce((sum, transaction) => sum + transaction.amount, 0);
  const successPct = filteredTx.length ? Math.round((completedTx.length / filteredTx.length) * 100) : 0;
  const transactingAgents = new Set(filteredTx.map((transaction) => transaction.agentId)).size;
  const rangeAgents = useMemo(() => {
    const agentIds = new Set(agents.map((agent) => agent.id));
    const transactingAgentIds = new Set(
      filteredTx
        .map((transaction) => transaction.agentId)
        .filter((agentId) => agentIds.has(agentId)),
    );

    return agents.filter((agent) => transactingAgentIds.has(agent.id));
  }, [agents, filteredTx]);
  const rangeAgentStatus = useMemo(() => {
    const totalAgentsInRange = rangeAgents.length;
    const statusCounts = {
      active: rangeAgents.filter((agent) => agent.status === "active").length,
      inactive: rangeAgents.filter((agent) => agent.status === "inactive").length,
      suspended: rangeAgents.filter((agent) => agent.status === "suspended").length,
    };

    return [
      { label: "Active", count: statusCounts.active, pct: totalAgentsInRange ? Math.round((statusCounts.active / totalAgentsInRange) * 100) : 0, bar: "bg-green-500" },
      { label: "Inactive", count: statusCounts.inactive, pct: totalAgentsInRange ? Math.round((statusCounts.inactive / totalAgentsInRange) * 100) : 0, bar: "bg-yellow-400" },
      { label: "Suspended", count: statusCounts.suspended, pct: totalAgentsInRange ? Math.round((statusCounts.suspended / totalAgentsInRange) * 100) : 0, bar: "bg-red-500" },
    ];
  }, [rangeAgents]);
  const rangeActive = rangeAgentStatus.find((status) => status.label === "Active")?.count ?? 0;
  const rangeInactive = rangeAgentStatus.find((status) => status.label === "Inactive")?.count ?? 0;
  const rangeSuspended = rangeAgentStatus.find((status) => status.label === "Suspended")?.count ?? 0;
  const rangeLowFloat = useMemo(
    () => rangeAgents.filter((agent) => agent.floatBalance < 20000 && agent.status !== "suspended"),
    [rangeAgents],
  );
  const rangeFloatTotal = useMemo(
    () => rangeAgents.reduce((sum, agent) => sum + agent.floatBalance, 0),
    [rangeAgents],
  );

  const chartData = useMemo(() => {
    const now = new Date();

    if (selectedRange === "daily") {
      const buckets = Array.from({ length: 24 }, (_, hour) => ({
        label: `${String(hour).padStart(2, "0")}:00`,
        vol: 0,
      }));

      completedTx.forEach((transaction) => {
        const hour = new Date(transaction.date).getHours();
        buckets[hour].vol += transaction.amount;
      });

      return buckets;
    }

    if (selectedRange === "weekly" || selectedRange === "monthly") {
      const totalDays = selectedRange === "weekly" ? 7 : 30;
      const buckets = Array.from({ length: totalDays }, (_, index) => {
        const bucketDate = new Date(now);
        bucketDate.setDate(now.getDate() - (totalDays - index - 1));
        bucketDate.setHours(0, 0, 0, 0);

        return {
          key: bucketDate.toDateString(),
          label: selectedRange === "weekly"
            ? bucketDate.toLocaleDateString("en", { weekday: "short" })
            : bucketDate.toLocaleDateString("en", { month: "short", day: "numeric" }),
          vol: 0,
        };
      });

      const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

      completedTx.forEach((transaction) => {
        const bucketKey = new Date(transaction.date).toDateString();
        const bucket = bucketMap.get(bucketKey);
        if (bucket) bucket.vol += transaction.amount;
      });

      return buckets.map(({ label, vol }) => ({ label, vol }));
    }

    if (selectedRange === "quarterly") {
      const startOfWeek = (date: Date) => {
        const next = new Date(date);
        const day = next.getDay();
        const diff = (day + 6) % 7;
        next.setDate(next.getDate() - diff);
        next.setHours(0, 0, 0, 0);
        return next;
      };

      const currentWeek = startOfWeek(now);
      const buckets = Array.from({ length: 13 }, (_, index) => {
        const bucketDate = new Date(currentWeek);
        bucketDate.setDate(currentWeek.getDate() - ((12 - index) * 7));
        return {
          key: bucketDate.toISOString(),
          label: `W${index + 1}`,
          vol: 0,
        };
      });

      const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

      completedTx.forEach((transaction) => {
        const bucketKey = startOfWeek(new Date(transaction.date)).toISOString();
        const bucket = bucketMap.get(bucketKey);
        if (bucket) bucket.vol += transaction.amount;
      });

      return buckets.map(({ label, vol }) => ({ label, vol }));
    }

    const buckets = Array.from({ length: 12 }, (_, index) => {
      const bucketDate = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
      return {
        key: `${bucketDate.getFullYear()}-${bucketDate.getMonth()}`,
        label: bucketDate.toLocaleDateString("en", { month: "short" }),
        vol: 0,
      };
    });

    const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

    completedTx.forEach((transaction) => {
      const bucketDate = new Date(transaction.date);
      const bucketKey = `${bucketDate.getFullYear()}-${bucketDate.getMonth()}`;
      const bucket = bucketMap.get(bucketKey);
      if (bucket) bucket.vol += transaction.amount;
    });

    return buckets.map(({ label, vol }) => ({ label, vol }));
  }, [completedTx, selectedRange]);

  const maxVol = Math.max(...chartData.map((bucket) => bucket.vol), 1);

  /* territory breakdown */
  const territoryStats = useMemo(() => territories.map(ter => {
    const terAgents = agents.filter(a => a.territoryId === ter.id);
    const terActive = terAgents.filter(a => a.status === "active").length;
    const terFloat  = terAgents.reduce((s,a)=>s+a.floatBalance,0);
    const territoryTx = filteredTx.filter((transaction) => transaction.territoryId === ter.id);
    const terVol = territoryTx.filter((transaction) => transaction.status === "completed").reduce((sum, transaction) => sum + transaction.amount, 0);
    return { ...ter, total: terAgents.length, active: terActive, float: terFloat, vol: terVol, txCount: territoryTx.length };
  }), [territories, agents, filteredTx]);

  /* top 5 agents by volume */
  const topAgents = useMemo(() => {
    const volumes = new Map<string, { volume: number; txCount: number }>();

    filteredTx.forEach((transaction) => {
      const current = volumes.get(transaction.agentId) ?? { volume: 0, txCount: 0 };
      volumes.set(transaction.agentId, {
        volume: current.volume + (transaction.status === "completed" ? transaction.amount : 0),
        txCount: current.txCount + 1,
      });
    });

    return agents
      .map((agent) => ({
        ...agent,
        rangeVolume: volumes.get(agent.id)?.volume ?? 0,
        rangeTxCount: volumes.get(agent.id)?.txCount ?? 0,
      }))
      .filter((agent) => agent.rangeTxCount > 0)
      .sort((left, right) => right.rangeVolume - left.rangeVolume)
      .slice(0, 5);
  }, [agents, filteredTx]);

  /* recent 8 transactions */
  const recentTx = filteredTx.slice(0, 50);
  const filteredRecentTx = useMemo(() => {
    const term = recentSearch.trim().toLowerCase();
    if (!term) return recentTx;
    return recentTx.filter((transaction) =>
      transaction.id.toLowerCase().includes(term) ||
      transaction.agentName.toLowerCase().includes(term) ||
      transaction.type.toLowerCase().includes(term) ||
      transaction.status.toLowerCase().includes(term),
    );
  }, [recentSearch, recentTx]);
  const recentTotalPages = Math.max(1, Math.ceil(filteredRecentTx.length / RECENT_TX_PAGE_SIZE));
  const pagedRecentTx = filteredRecentTx.slice((recentPage - 1) * RECENT_TX_PAGE_SIZE, recentPage * RECENT_TX_PAGE_SIZE);

  const filteredLowFloat = useMemo(() => {
    const term = lowFloatSearch.trim().toLowerCase();
    if (!term) return rangeLowFloat;
    return rangeLowFloat.filter((agent) =>
      agent.id.toLowerCase().includes(term) ||
      agent.name.toLowerCase().includes(term),
    );
  }, [lowFloatSearch, rangeLowFloat]);
  const lowFloatTotalPages = Math.max(1, Math.ceil(filteredLowFloat.length / LOW_FLOAT_PAGE_SIZE));
  const pagedLowFloat = filteredLowFloat.slice((lowFloatPage - 1) * LOW_FLOAT_PAGE_SIZE, lowFloatPage * LOW_FLOAT_PAGE_SIZE);

  const TX_STATUS_DOT: Record<string,string> = {
    completed:"bg-green-400", pending:"bg-yellow-400", failed:"bg-red-400",
  };

  const kpis = [
    { label:"Total Agents",      value: rangeAgents.length,        sub:`${rangeActive} active`,   icon:"bx bx-group",          bg:"bg-blue-50 dark:bg-blue-500/10",      ic:"text-blue-600"    },
    { label:"Suspended",         value: rangeSuspended,            sub:`${rangeInactive} inactive`, icon:"bx bx-block",         bg:"bg-red-50 dark:bg-red-500/10",        ic:"text-red-600"     },
    { label:"Low Float Alerts",  value: rangeLowFloat.length,      sub:`${rangeMeta.label} agents`, icon:"bx bx-error-circle",   bg:"bg-yellow-50 dark:bg-yellow-500/10",  ic:"text-yellow-600"  },
    { label:"Network Float",     value: fmtRWF(rangeFloatTotal),   sub:rangeMeta.label,           icon:"bx bx-wallet-alt",      bg:"bg-purple-50 dark:bg-purple-500/10",  ic:"text-purple-600"  },
    { label:`${rangeMeta.label} Volume`,      value: fmtRWF(selectedVolume),    sub:`${filteredTx.length} txns`,       icon:"bx bx-transfer-alt",    bg:"bg-green-50 dark:bg-green-500/10",    ic:"text-green-600"   },
    { label:`${rangeMeta.label} Success Rate`, value: `${successPct}%`,          sub:`${failedTx} failed`,              icon:"bx bx-check-shield",    bg:"bg-indigo-50 dark:bg-indigo-500/10",  ic:"text-indigo-600"  },
    { label:`${rangeMeta.label} Active Agents`,value: transactingAgents,         sub:rangeMeta.comparisonText,          icon:"bx bx-line-chart",      bg:"bg-teal-50 dark:bg-teal-500/10",      ic:"text-teal-600"    },
    { label:"Sectors",                         value: sectors.length,            sub:`${territories.length} territories`, icon:"bx bx-sitemap", bg:"bg-orange-50 dark:bg-orange-500/10", ic:"text-orange-600" },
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
        <AdminDateRangeBar description="Apply one time range across volume cards, rankings, territory activity, and recent transactions." />

        {/* ── KPIs ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          {kpis.map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
              <div className={`w-8 h-8 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-2 ${k.ic}`}>
                <i className={`${k.icon} text-base`}></i>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
              <p className="text-xs font-medium text-gray-800 dark:text-white/85 mt-0.5">{k.label}</p>
              <p className="text-xs text-gray-600 dark:text-white/60">{k.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Daily volume bar chart ── */}
          <div className="lg:col-span-2 bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">{rangeMeta.chartTitle} — {rangeMeta.label}</h3>
              <span className="text-xs text-gray-600 dark:text-white/65">{fmtRWF(selectedVolume)} total</span>
            </div>
            <div className="flex items-end gap-2 h-36 overflow-x-auto pb-1">
              {chartData.map((bucket) => (
                <div key={bucket.label} className="flex flex-col items-center gap-1 flex-1 min-w-7">
                  <span className="text-xs text-gray-700 dark:text-white/75 font-medium">{bucket.vol > 0 ? fmtRWF(bucket.vol).replace("RWF ","").replace(",000","k") : ""}</span>
                  <div
                    className="w-full bg-indigo-500 dark:bg-indigo-600 rounded-t-md transition-all hover:bg-indigo-600"
                    style={{ height:`${Math.max((bucket.vol/maxVol)*100,2)}%`, minHeight:"4px" }}
                    title={fmtRWF(bucket.vol)}
                  />
                  <span className="text-xs text-gray-600 dark:text-white/60 whitespace-nowrap">{bucket.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Agent status donut ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4 gap-3">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Agent Status</h3>
              <span className="text-[11px] text-gray-600 dark:text-white/60">{rangeMeta.label}</span>
            </div>
            {rangeAgents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-gray-500 dark:text-white/55">
                <i className="bx bx-user-x text-4xl mb-2"></i>
                <p className="text-sm">No agents transacted in {rangeMeta.label.toLowerCase()}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {rangeAgentStatus.map((status) => (
                  <div key={status.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-700 dark:text-white/80 font-medium">{status.label}</span>
                      <span className="text-gray-600 dark:text-white/60">{status.count} ({status.pct}%)</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-2">
                      <div className={`${status.bar} h-2 rounded-full`} style={{width:`${status.pct}%`}} />
                    </div>
                  </div>
                ))}
              </div>
            )}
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
                    <span className="text-xs text-gray-600 dark:text-white/60">{t.active}/{t.total} active</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-gray-600 dark:text-white/60">Float</p>
                      <p className="font-semibold text-gray-700 dark:text-white/80">{fmtRWF(t.float)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 dark:text-white/60">{rangeMeta.territoryLabel}</p>
                      <p className="font-semibold text-indigo-600">{fmtRWF(t.vol)}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-600 dark:text-white/55 mt-2">{t.txCount} transactions in range</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Top agents ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-4 gap-3">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Top Agents by Volume</h3>
              <span className="text-[11px] text-gray-600 dark:text-white/60">{rangeMeta.label}</span>
            </div>
            {topAgents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-gray-500 dark:text-white/55">
                <i className="bx bx-bar-chart-square text-4xl mb-2"></i>
                <p className="text-sm">No agent transactions in the selected range</p>
              </div>
            ) : (
              <div className="space-y-3">
                {topAgents.map((a,i) => {
                  const sec = sectors.find(s=>s.id===a.sectorId);
                  return (
                    <div key={a.id} className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-600 flex-shrink-0">{i+1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                          <p className="text-xs text-gray-700 dark:text-white/65 ml-2 whitespace-nowrap">{fmtRWF(a.rangeVolume)}</p>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-1.5 mt-1">
                          <div className="bg-indigo-500 h-1.5 rounded-full" style={{width:`${(a.rangeVolume/(topAgents[0]?.rangeVolume || 1))*100}%`}} />
                        </div>
                        <p className="text-xs text-gray-600 dark:text-white/55 mt-0.5">{sec?.name} · {a.rangeTxCount} txns</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Recent transactions ── */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Recent Transactions</h3>
              <button onClick={()=>nav(`${base}admin/reports`)} className="text-xs text-indigo-600 hover:underline">View all</button>
            </div>
            <div className="relative mb-3">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                value={recentSearch}
                onChange={(event) => { setRecentSearch(event.target.value); setRecentPage(1); }}
                placeholder="Search ID, agent, type, status..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-xs text-gray-800 dark:text-white"
              />
            </div>
            {filteredRecentTx.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-gray-500 dark:text-white/55">
                <i className="bx bx-time-five text-4xl mb-2"></i>
                <p className="text-sm">No transactions found for {rangeMeta.label.toLowerCase()}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pagedRecentTx.map(t => (
                  <div key={t.id} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${TX_STATUS_DOT[t.status]}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 dark:text-white font-medium truncate">{t.agentName}</p>
                      <p className="text-xs text-gray-600 dark:text-white/55">{t.type.replace("_"," ")} · {fmtRWF(t.amount)}</p>
                    </div>
                    <span className="text-xs text-gray-600 dark:text-white/55 whitespace-nowrap">{new Date(t.date).toLocaleDateString("en",{month:"short",day:"numeric"})}</span>
                  </div>
                ))}
              </div>
            )}
            <TablePagination
              page={recentPage}
              totalPages={recentTotalPages}
              totalItems={filteredRecentTx.length}
              pageSize={RECENT_TX_PAGE_SIZE}
              onChange={setRecentPage}
              itemLabel="recent transactions"
            />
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
              <span className="text-xs text-red-600 font-semibold bg-red-50 dark:bg-red-500/10 px-2 py-0.5 rounded-full">{rangeLowFloat.length} alerts</span>
            </div>
            <div className="relative mb-3">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                value={lowFloatSearch}
                onChange={(event) => { setLowFloatSearch(event.target.value); setLowFloatPage(1); }}
                placeholder="Search by agent name or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-xs text-gray-800 dark:text-white"
              />
            </div>
            {filteredLowFloat.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-gray-500 dark:text-white/55">
                <i className="bx bx-check-circle text-4xl mb-2 text-green-400"></i>
                <p className="text-sm">All agents have adequate float</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pagedLowFloat.map(a => (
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
            <TablePagination
              page={lowFloatPage}
              totalPages={lowFloatTotalPages}
              totalItems={filteredLowFloat.length}
              pageSize={LOW_FLOAT_PAGE_SIZE}
              onChange={setLowFloatPage}
              itemLabel="low float agents"
            />
          </div>
        </div>

      </div>
    </Fragment>
  );
};

export default AdminDashboard;
