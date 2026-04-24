/**
 * FINANCE ROLE DASHBOARD
 * Monitor all money flows, float distribution, detect inconsistencies.
 * Read-only: no operational actions.
 */
import { FC, Fragment, useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF, fmtK, DemoTransaction } from "../../store/demoStore";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { pdfHeader, pdfSummaryBox, pdfSection, pdfTable, pdfFooters } from "../../lib/pdfUtils";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

const StatCard = ({ label, value, sub, icon, color, bgColor }: any) => (
  <div className={`rounded-xl p-5 border shadow-sm flex items-center gap-4 ${bgColor} border-transparent`}>
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/50`}>
      <i className={`${icon} text-2xl ${color}`}></i>
    </div>
    <div>
      <p className={`text-xs font-semibold uppercase tracking-wide opacity-70 ${color}`}>{label}</p>
      <p className={`text-2xl font-bold mt-0.5 ${color}`}>{value}</p>
      {sub && <p className={`text-xs mt-0.5 opacity-60 ${color}`}>{sub}</p>}
    </div>
  </div>
);

const txTypeLabel: Record<string,string> = {
  cash_in:            "Cash In",
  cash_out:           "Cash Out",
  float_purchase:     "Float Purchase",
  float_loan:         "Float Loan",
  float_distribution: "Distribution",
};

const actorRoleLabel: Record<string,string> = {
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
    return tx.agentName;
  }
  if (tx.type === "float_purchase") return "DDIN Float Mgmt";
  if (tx.type === "float_loan")     return tx.agentName;
  return "Customer";
};

const FinanceDashboard: FC = () => {
  const { state, getMonthTx, getWeekTx, getTodayTx, getNetworkFloatTotal, getLowFloatAgents } = useDemoStore();
  const [tab, setTab] = useState<"overview"|"float"|"transactions"|"issues">("overview");
  const [filterStatus,    setFilterStatus]    = useState<string>("all");
  const [filterType,      setFilterType]      = useState<string>("all");
  const [filterTerritory, setFilterTerritory] = useState<string>("all");
  const [dateFrom,        setDateFrom]        = useState<string>("");
  const [dateTo,          setDateTo]          = useState<string>("");
  const [amtMin,          setAmtMin]          = useState<string>("");
  const [amtMax,          setAmtMax]          = useState<string>("");

  const monthTx = getMonthTx();
  const weekTx  = getWeekTx();
  const todayTx = getTodayTx();

  const completed = (pool: DemoTransaction[]) => pool.filter(t=>t.status==="completed");
  const failed    = (pool: DemoTransaction[]) => pool.filter(t=>t.status==="failed");
  const pending   = (pool: DemoTransaction[]) => pool.filter(t=>t.status==="pending");

  const monthVol = completed(monthTx).reduce((s,t)=>s+t.amount,0);
  const weekVol  = completed(weekTx).reduce((s,t)=>s+t.amount,0);
  const todayVol = completed(todayTx).reduce((s,t)=>s+t.amount,0);
  const failedCount = failed(monthTx).length;

  // Daily volume last 14 days
  const dailyTrend = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (13 - i)); d.setHours(0,0,0,0);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      const dayTxs = state.transactions.filter(t => {
        const td = new Date(t.date);
        return td >= d && td < next && t.status === "completed";
      });
      return {
        label: d.toLocaleDateString("en",{month:"short",day:"numeric"}),
        vol: dayTxs.reduce((s,t)=>s+t.amount,0),
        count: dayTxs.length,
      };
    });
  }, [state.transactions]);

  // Type breakdown
  const typeBreakdown = useMemo(() => {
    const map: Record<string,number> = {};
    completed(monthTx).forEach(t => { map[t.type] = (map[t.type]||0) + t.amount; });
    return Object.entries(map).map(([type, amount]) => ({ type, amount })).sort((a,b)=>b.amount-a.amount);
  }, [monthTx]);

  // Territory float snapshot
  const floatByTerritory = state.territories.map(ter => {
    const agents = state.agents.filter(a=>a.territoryId===ter.id);
    return {
      name: ter.name,
      total: agents.reduce((s,a)=>s+a.floatBalance,0),
      agents: agents.length,
      lowCount: agents.filter(a=>a.floatBalance<20000).length,
    };
  });

  // Inconsistencies: failed txns, low float, inactive
  const issues = useMemo(() => {
    const results: { severity: "critical"|"high"|"medium"; text: string }[] = [];
    const lf = getLowFloatAgents(10000);
    if (lf.length) results.push({ severity:"critical", text:`${lf.length} agents with float below RWF 10,000` });
    if (failed(monthTx).length > 10) results.push({ severity:"high", text:`${failed(monthTx).length} failed transactions this month` });
    if (pending(monthTx).length > 5) results.push({ severity:"medium", text:`${pending(monthTx).length} transactions pending clearance` });
    const inactive = state.agents.filter(a=>a.status==="inactive");
    if (inactive.length) results.push({ severity:"medium", text:`${inactive.length} agents inactive for 5+ days` });
    const suspended = state.agents.filter(a=>a.status==="suspended");
    if (suspended.length) results.push({ severity:"high", text:`${suspended.length} suspended agents holding zero float` });
    return results;
  }, [state, monthTx]);

  // Filtered transaction list
  const filteredTx = useMemo(() => {
    return state.transactions.filter(t => {
      if (filterStatus    !== "all" && t.status      !== filterStatus)    return false;
      if (filterType      !== "all" && t.type        !== filterType)      return false;
      if (filterTerritory !== "all" && t.territoryId !== filterTerritory) return false;
      if (dateFrom && new Date(t.date) < new Date(dateFrom)) return false;
      if (dateTo   && new Date(t.date) > new Date(dateTo + "T23:59:59")) return false;
      const min = parseFloat(amtMin); if (!isNaN(min) && t.amount < min) return false;
      const max = parseFloat(amtMax); if (!isNaN(max) && t.amount > max) return false;
      return true;
    }).slice(0, 100);
  }, [state.transactions, filterStatus, filterType, filterTerritory, dateFrom, dateTo, amtMin, amtMax]);

  // Export functions
  const exportPDF = () => {
    const doc = new jsPDF();
    let y = pdfHeader(doc, "Finance Dashboard Report", [
      `Records: ${filteredTx.length}  ·  Network Float: ${fmtRWF(getNetworkFloatTotal())}`,
    ]);

    y = pdfSummaryBox(doc, y, [
      { label: "Month Volume",  value: fmtRWF(monthVol) },
      { label: "Week Volume",   value: fmtRWF(weekVol) },
      { label: "Today Volume",  value: fmtRWF(todayVol) },
      { label: "Failed (Month)", value: String(failedCount) },
      { label: "Network Float", value: fmtRWF(getNetworkFloatTotal()) },
      { label: "Low Float Agents", value: String(getLowFloatAgents(10000).length) },
    ], 3);

    y = pdfSection(doc, y, "Transaction Ledger");
    pdfTable(doc, {
      startY: y,
      head: [["#", "Reference", "Actor", "Actor Role", "From", "To", "Type", "Amount (RWF)", "Status", "Date"]],
      body: filteredTx.slice(0, 400).map((tx, i) => [
        i + 1,
        tx.id,
        tx.agentName,
        actorRoleLabel[tx.type] ?? "Agent",
        tx.agentName,
        getReceiver(tx),
        txTypeLabel[tx.type] ?? tx.type,
        fmtRWF(tx.amount),
        tx.status,
        new Date(tx.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      ]),
      columnStyles: {
        0: { cellWidth: 8 },
        7: { halign: "right" },
      },
    });

    pdfFooters(doc);
    doc.save(`finance-report-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportExcel = () => {
    const rows = filteredTx.map(tx => ({
      "ID": tx.id,
      "Agent": tx.agentName,
      "Type": txTypeLabel[tx.type],
      "Amount (RWF)": tx.amount,
      "Status": tx.status,
      "Date": new Date(tx.date).toLocaleString(),
      "Territory": state.territories.find(t=>t.id===tx.territoryId)?.name ?? "",
      "Sector": state.sectors.find(s=>s.id===tx.sectorId)?.name ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, "finance-report.xlsx");
  };

  const areaOptions: any = {
    chart: { type: "area", toolbar: { show:false }, background:"transparent" },
    fill: { type: "gradient", gradient: { shadeIntensity:1, opacityFrom:0.4, opacityTo:0.05 } },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    colors: ["#6366f1","#06b6d4"],
    xaxis: { categories: dailyTrend.map(d=>d.label), labels: { rotate:-30, style:{ fontSize:"10px" } }, axisBorder:{show:false}, axisTicks:{show:false} },
    yaxis: { labels: { formatter:(v:number)=>fmtK(v) } },
    grid: { borderColor:"#f1f5f9", strokeDashArray:3 },
    legend: { position:"top" },
  };

  const typeBarOptions: any = {
    chart: { type:"bar", toolbar:{show:false}, background:"transparent" },
    plotOptions: { bar: { horizontal:true, borderRadius:4 } },
    dataLabels: { enabled: false },
    colors: ["#6366f1"],
    xaxis: { categories: typeBreakdown.map(t=>txTypeLabel[t.type]), labels:{ formatter:(v:number)=>fmtK(v) } },
    grid: { borderColor:"#f1f5f9", strokeDashArray:3 },
  };

  const severityColor = { critical:"bg-red-100 text-red-700 border-red-200", high:"bg-orange-100 text-orange-700 border-orange-200", medium:"bg-yellow-100 text-yellow-700 border-yellow-200" };

  return (
    <Fragment>
      <Pageheader currentpage="Finance Center" activepage="Finance" mainpage="Finance Center" />

      <div className="space-y-5">

        {/* KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Month Volume"   value={`RWF ${fmtK(monthVol)}`}  sub={`${monthTx.length} transactions`}  icon="bx bx-bar-chart-alt-2" color="text-indigo-700" bgColor="bg-indigo-50 dark:bg-indigo-500/10" />
          <StatCard label="Network Float"  value={`RWF ${fmtK(getNetworkFloatTotal())}`} sub="across all agents"  icon="bx bx-wallet"          color="text-teal-700"   bgColor="bg-teal-50 dark:bg-teal-500/10"   />
          <StatCard label="Failed (Month)" value={String(failedCount)}       sub="transactions"                      icon="bx bx-x-circle"        color="text-red-700"    bgColor="bg-red-50 dark:bg-red-500/10"     />
          <StatCard label="Pending Clear"  value={String(pending(monthTx).length)} sub="awaiting confirmation"    icon="bx bx-time"            color="text-amber-700"  bgColor="bg-amber-50 dark:bg-amber-500/10" />
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 border-b border-gray-200 dark:border-defaultborder/10">
          {(["overview","float","transactions","issues"] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)}
              className={`px-4 py-2.5 text-sm font-semibold capitalize rounded-t-lg transition-colors ${tab===t?"border-b-2 border-indigo-500 text-indigo-600":"text-gray-500 hover:text-gray-700 dark:text-white/50 dark:hover:text-white/80"}`}>
              {t === "issues" ? `Issues ${issues.length>0?`(${issues.length})`:""}` : t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
          <div className="ml-auto flex gap-2 pb-1">
            <button onClick={exportPDF}   className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1"><i className="bx bx-file-pdf"></i>PDF</button>
            <button onClick={exportExcel} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 flex items-center gap-1"><i className="bx bx-spreadsheet"></i>Excel</button>
          </div>
        </div>

        {/* Overview Tab */}
        {tab === "overview" && (
          <div className="space-y-4">
            {/* Volume Trend */}
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-gray-800 dark:text-white">14-Day Volume Trend</h3>
                  <p className="text-xs text-gray-400">Completed transactions · network-wide</p>
                </div>
                <div className="flex gap-4 text-right">
                  <div>
                    <p className="text-xs text-gray-400">Today</p>
                    <p className="font-bold text-gray-900 dark:text-white">{fmtRWF(todayVol)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">This Week</p>
                    <p className="font-bold text-gray-900 dark:text-white">{fmtRWF(weekVol)}</p>
                  </div>
                </div>
              </div>
              <ReactApexChart
                type="area"
                series={[
                  { name: "Volume", data: dailyTrend.map(d=>d.vol) },
                  { name: "Transactions", data: dailyTrend.map(d=>d.count * 5000) },
                ]}
                options={areaOptions}
                height={240}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Type Breakdown */}
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Volume by Type</h3>
                <p className="text-xs text-gray-400 mb-3">This month · completed only</p>
                <ReactApexChart
                  type="bar"
                  series={[{ name: "Volume", data: typeBreakdown.map(t=>t.amount) }]}
                  options={typeBarOptions}
                  height={200}
                />
              </div>

              {/* Float by Territory */}
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Float by Territory</h3>
                <p className="text-xs text-gray-400 mb-4">Live snapshot</p>
                <div className="space-y-4">
                  {floatByTerritory.map(ter => (
                    <div key={ter.name}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700 dark:text-white">{ter.name}</span>
                        <div className="flex items-center gap-2">
                          {ter.lowCount > 0 && <span className="text-xs text-red-600 font-semibold">{ter.lowCount} low</span>}
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{fmtRWF(ter.total)}</span>
                        </div>
                      </div>
                      <div className="h-2 bg-gray-100 dark:bg-bodybg rounded-full">
                        <div className="h-2 bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${Math.round((ter.total/Math.max(getNetworkFloatTotal(),1))*100)}%` }}></div>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{ter.agents} agents · {Math.round((ter.total/Math.max(getNetworkFloatTotal(),1))*100)}% of network float</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Float Tab */}
        {tab === "float" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {floatByTerritory.map(ter => (
                <div key={ter.name} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                  <h4 className="font-semibold text-gray-800 dark:text-white">{ter.name}</h4>
                  <p className="text-2xl font-bold text-indigo-600 mt-2">{fmtRWF(ter.total)}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 dark:bg-bodybg rounded-lg p-2 text-center">
                      <p className="text-xs text-gray-400">Agents</p>
                      <p className="font-bold text-gray-800 dark:text-white">{ter.agents}</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-500/10 rounded-lg p-2 text-center">
                      <p className="text-xs text-red-500">Low Float</p>
                      <p className="font-bold text-red-600">{ter.lowCount}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* All agents float table */}
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Agent Float Balances</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                      <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                      <th className="pb-2 font-semibold text-gray-500">Agent</th>
                      <th className="pb-2 font-semibold text-gray-500">Territory</th>
                      <th className="pb-2 font-semibold text-gray-500">Sector</th>
                      <th className="pb-2 font-semibold text-gray-500">Balance</th>
                      <th className="pb-2 font-semibold text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.agents].sort((a,b)=>b.floatBalance-a.floatBalance).map((agent, index) => {
                      const ter = state.territories.find(t=>t.id===agent.territoryId);
                      const sec = state.sectors.find(s=>s.id===agent.sectorId);
                      const isLow = agent.floatBalance < 20000;
                      return (
                        <tr key={agent.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                          <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, state.agents.length || 1)}</td>
                          <td className="py-2.5 font-medium text-gray-800 dark:text-white">{agent.name}</td>
                          <td className="py-2.5 text-gray-500 text-xs">{ter?.name}</td>
                          <td className="py-2.5 text-gray-500 text-xs">{sec?.name}</td>
                          <td className="py-2.5 font-semibold">
                            <span className={isLow ? "text-red-600":"text-gray-900 dark:text-white"}>{fmtRWF(agent.floatBalance)}</span>
                            {isLow && <span className="ml-2 text-xs bg-red-50 text-red-600 px-1.5 py-0.5 rounded-full">LOW</span>}
                          </td>
                          <td className="py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${agent.status==="active"?"bg-green-100 text-green-700":agent.status==="inactive"?"bg-yellow-100 text-yellow-700":"bg-red-100 text-red-700"}`}>{agent.status}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Transactions Tab */}
        {tab === "transactions" && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              {/* Filters */}
              <div className="flex flex-wrap gap-3 mb-4 items-end">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
                  <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-36">
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Type</label>
                  <select value={filterType} onChange={e=>setFilterType(e.target.value)}
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-44">
                    <option value="all">All Types</option>
                    {Object.entries(txTypeLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Territory</label>
                  <select value={filterTerritory} onChange={e=>setFilterTerritory(e.target.value)}
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-40">
                    <option value="all">All Territories</option>
                    {state.territories.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">From</label>
                  <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-36" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">To</label>
                  <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)}
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-36" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Min (RWF)</label>
                  <input type="number" value={amtMin} onChange={e=>setAmtMin(e.target.value)} placeholder="0"
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-28" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Max (RWF)</label>
                  <input type="number" value={amtMax} onChange={e=>setAmtMax(e.target.value)} placeholder="∞"
                    className="border border-gray-200 dark:border-defaultborder/20 dark:bg-bodybg dark:text-white rounded-lg px-3 py-1.5 text-sm outline-none w-28" />
                </div>
                <p className="text-xs text-gray-400 self-end pb-2">{filteredTx.length} results</p>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                    <tr>
                      <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Reference</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Actor</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Actor Role</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Receiver</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Territory</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Type</th>
                      <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Amount</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Status</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                    {filteredTx.map((tx, index)=>{
                      const statusColor: Record<string,string>={completed:"bg-green-100 text-green-700",pending:"bg-yellow-100 text-yellow-700",failed:"bg-red-100 text-red-700"};
                      const ter = state.territories.find(t=>t.id===tx.territoryId);
                      return (
                        <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-bodybg">
                          <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, filteredTx.length || 1)}</td>
                          <td className="px-3 py-2.5 font-mono text-xs text-gray-400 whitespace-nowrap">{tx.id}</td>
                          <td className="px-3 py-2.5 font-medium text-gray-800 dark:text-white whitespace-nowrap">{tx.agentName}</td>
                          <td className="px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{actorRoleLabel[tx.type] ?? "Agent"}</td>
                          <td className="px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{getReceiver(tx)}</td>
                          <td className="px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{ter?.name ?? "—"}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">{txTypeLabel[tx.type]}</span></td>
                          <td className="px-3 py-2.5 text-right font-semibold text-gray-800 dark:text-white whitespace-nowrap">{fmtRWF(tx.amount)}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor[tx.status]}`}>{tx.status}</span></td>
                          <td className="px-3 py-2.5 text-xs text-gray-400 whitespace-nowrap">{new Date(tx.date).toLocaleString("en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Issues Tab */}
        {tab === "issues" && (
          <div className="space-y-3">
            {issues.length === 0 ? (
              <div className="bg-green-50 dark:bg-green-500/10 rounded-xl p-8 text-center">
                <i className="bx bx-check-shield text-4xl text-green-500 mb-2"></i>
                <p className="font-semibold text-green-700 dark:text-green-400">No financial inconsistencies detected</p>
                <p className="text-xs text-green-600/70 mt-1">All flows are within normal parameters</p>
              </div>
            ) : issues.map((issue, i) => (
              <div key={i} className={`border rounded-xl p-4 flex items-start gap-3 ${severityColor[issue.severity]}`}>
                <i className={`bx bx-error-circle text-xl mt-0.5 ${issue.severity==="critical"?"text-red-600":issue.severity==="high"?"text-orange-600":"text-yellow-600"}`}></i>
                <div>
                  <span className={`text-xs font-bold uppercase tracking-wide ${issue.severity==="critical"?"text-red-700":issue.severity==="high"?"text-orange-700":"text-yellow-700"}`}>{issue.severity}</span>
                  <p className="font-medium mt-0.5">{issue.text}</p>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default FinanceDashboard;
