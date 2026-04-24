/**
 * SECTOR CHAMPION DASHBOARD
 * Sector-level: manage agents within assigned sector only.
 * Same capabilities as TC but narrower scope.
 */
import { FC, Fragment, useMemo, useState } from "react";
import TablePagination from "../../components/common/table-pagination";
import { useNavigate } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF, fmtK } from "../../store/demoStore";
import { useAuth } from "../../components/common/contextapi";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { pdfHeader, pdfSummaryBox, pdfSection, pdfTable, pdfFooters } from "../../lib/pdfUtils";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "../admin/admin-date-range";

const Stat = ({ label, value, sub, icon, bg }: any) => (
  <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
    <div className="flex items-center gap-3 mb-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bg}`}>
        <i className={`${icon} text-lg`}></i>
      </div>
      <p className="text-xs text-gray-500 dark:text-white/50 font-semibold uppercase tracking-wide">{label}</p>
    </div>
    <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

const StatusBadge = ({ s }: { s: string }) => {
  const c: Record<string,string> = { active:"bg-green-100 text-green-700", inactive:"bg-yellow-100 text-yellow-700", suspended:"bg-red-100 text-red-700" };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c[s]??"bg-gray-100 text-gray-600"}`}>{s}</span>;
};

const txTypeLabel: Record<string,string> = {
  cash_in:"Cash In", cash_out:"Cash Out", float_purchase:"Float Purchase", float_loan:"Float Loan", float_distribution:"Distribution",
};

const SCDashboard: FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { state, getAgentsBySector, getTxBySector, getSectorFloatTotal, getLowFloatAgents } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const rangeMeta = getRangeMeta(selectedRange);

  const mySectorId  = user?.sectorId ?? state.sectors[0]?.id ?? "SEC-01";
  const mySector    = state.sectors.find(s=>s.id===mySectorId);
  const myTerritory = state.territories.find(t=>t.id===mySector?.territoryId);

  const [tab, setTab] = useState<"overview"|"agents"|"float"|"analytics"|"reports">("overview");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [agentPage, setAgentPage]       = useState(1);
  const [reportPage, setReportPage]     = useState(1);

  const AGENT_PAGE_SIZE  = 20;
  const REPORT_PAGE_SIZE = 20;

  const myAgents  = getAgentsBySector(mySectorId);
  const myTxs     = getTxBySector(mySectorId);
  const rangeTx   = useMemo(
    () => filterByAdminRange(myTxs, selectedRange, (transaction) => transaction.date),
    [myTxs, selectedRange],
  );
  const todayTx   = rangeTx;
  const weekTx    = rangeTx;
  const monthTx   = rangeTx;
  const floatTot  = getSectorFloatTotal(mySectorId);
  const lowFloat  = getLowFloatAgents(20000).filter(a=>a.sectorId===mySectorId);

  const active    = myAgents.filter(a=>a.status==="active");
  const inactive  = myAgents.filter(a=>a.status==="inactive");
  const suspended = myAgents.filter(a=>a.status==="suspended");
  const weekVol   = weekTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0);
  const todayVol  = todayTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0);

  // 7-day trend
  const weeklyData = useMemo(() => Array.from({length:7},(_,i)=>{
    const d = new Date(); d.setDate(d.getDate()-(6-i));
    const label = d.toLocaleDateString("en",{weekday:"short"});
    const vol = rangeTx.filter(t=>{const td=new Date(t.date);return td.getDate()===d.getDate()&&td.getMonth()===d.getMonth()&&t.status==="completed";}).reduce((s,t)=>s+t.amount,0);
    return { label, vol };
  }), [rangeTx]);

  // Filtered agents
  const filteredAgents = myAgents.filter(a => statusFilter==="all"||a.status===statusFilter);
  const agentTotalPages = Math.max(1, Math.ceil(filteredAgents.length / AGENT_PAGE_SIZE));
  const safeAgentPage   = Math.min(agentPage, agentTotalPages);
  const pagedAgents     = filteredAgents.slice((safeAgentPage - 1) * AGENT_PAGE_SIZE, safeAgentPage * AGENT_PAGE_SIZE);

  // Shared-range transactions
  const reportTx = rangeTx;
  const reportTotalPages = Math.max(1, Math.ceil(reportTx.length / REPORT_PAGE_SIZE));
  const safeReportPage   = Math.min(reportPage, reportTotalPages);
  const pagedReportTx    = reportTx.slice((safeReportPage - 1) * REPORT_PAGE_SIZE, safeReportPage * REPORT_PAGE_SIZE);

  // Export
  const exportPDF = () => {
    const doc = new jsPDF();
    const completedVol = reportTx.filter(t => t.status === "completed").reduce((s, t) => s + t.amount, 0);

    let y = pdfHeader(doc, `Sector Report — ${mySector?.name ?? "Sector"}`, [
      `Champion: ${mySector?.championName ?? "—"}  ·  Territory: ${myTerritory?.name ?? "—"}  ·  Period: ${rangeMeta.label}`,
    ]);

    y = pdfSummaryBox(doc, y, [
      { label: "Completed Volume",  value: fmtRWF(completedVol) },
      { label: "Transactions",      value: String(reportTx.length) },
      { label: "Active Agents",     value: `${active.length} / ${myAgents.length}` },
      { label: "Sector Float",      value: fmtRWF(floatTot) },
      { label: "Low Float Agents",  value: String(lowFloat.length) },
    ], 3);

    y = pdfSection(doc, y, "Agent Float Snapshot");
    pdfTable(doc, {
      startY: y,
      head: [["#", "Agent", "Phone", "Status", "Float (RWF)", "Volume (RWF)", "Transactions", "Last Active"]],
      body: filteredAgents.map((a, i) => [
        i + 1,
        a.name,
        a.phone,
        a.status,
        fmtRWF(a.floatBalance),
        fmtRWF(a.totalVolume),
        a.txCount,
        a.lastActive,
      ]),
      columnStyles: {
        0: { cellWidth: 8 },
        4: { halign: "right" },
        5: { halign: "right" },
        6: { halign: "right" },
      },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
    if (y > 250) { doc.addPage(); y = 20; }

    y = pdfSection(doc, y, "Transaction Ledger");
    pdfTable(doc, {
      startY: y,
      head: [["#", "Reference", "Agent", "Type", "Amount (RWF)", "Status", "Date"]],
      body: reportTx.slice(0, 200).map((t, i) => [
        i + 1,
        t.id,
        t.agentName,
        txTypeLabel[t.type] ?? t.type,
        fmtRWF(t.amount),
        t.status,
        new Date(t.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      ]),
      columnStyles: {
        0: { cellWidth: 8 },
        4: { halign: "right" },
      },
    });

    pdfFooters(doc);
    doc.save(`sector-report-${selectedRange}-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportExcel = () => {
    const rows = filteredAgents.map(a=>({
      "Name": a.name, "Phone": a.phone,
      "Status": a.status,
      "Float (RWF)": a.floatBalance,
      "Volume (RWF)": a.totalVolume,
      "Txns": a.txCount,
      "Last Active": a.lastActive,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Agents");
    const txRows = reportTx.map(t=>({
      "ID": t.id, "Agent": t.agentName, "Type": txTypeLabel[t.type],
      "Amount": t.amount, "Status": t.status, "Date": new Date(t.date).toLocaleString(),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows), "Transactions");
    XLSX.writeFile(wb, `sector-report-${selectedRange}.xlsx`);
  };

  const lineOptions: any = {
    chart: { type:"area", toolbar:{show:false}, background:"transparent" },
    fill: { type:"gradient", gradient:{opacityFrom:0.35,opacityTo:0.05} },
    dataLabels: { enabled:false },
    stroke: { curve:"smooth", width:2 },
    colors: ["#06b6d4"],
    xaxis: { categories: weeklyData.map(d=>d.label), axisBorder:{show:false}, axisTicks:{show:false} },
    yaxis: { labels:{ formatter:(v:number)=>fmtK(v) } },
    grid: { borderColor:"#f1f5f9", strokeDashArray:3 },
  };

  const donutOptions: any = {
    chart: { type:"donut", toolbar:{show:false} },
    labels: ["Active","Inactive","Suspended"],
    colors: ["#22c55e","#f59e0b","#ef4444"],
    dataLabels: { enabled:false },
    legend: { position:"bottom", fontSize:"12px" },
    plotOptions: { pie:{ donut:{ size:"70%" } } },
  };

  const volBarOptions: any = {
    chart: { type:"bar", toolbar:{show:false}, background:"transparent" },
    plotOptions: { bar:{ borderRadius:5, columnWidth:"55%" } },
    dataLabels: { enabled:false },
    colors: ["#06b6d4"],
    xaxis: { categories: weeklyData.map(d=>d.label), axisBorder:{show:false}, axisTicks:{show:false} },
    yaxis: { labels:{ formatter:(v:number)=>fmtK(v) } },
    grid: { borderColor:"#f1f5f9", strokeDashArray:3 },
  };

  return (
    <Fragment>
      <Pageheader currentpage={`${mySector?.name ?? "Sector"} — Overview`} activepage="Sector Champion" mainpage="Dashboard" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Use one shared date range across sector KPIs, analytics, and reports." />

        {/* Sector Banner */}
        <div className="bg-gradient-to-r from-cyan-500 to-teal-600 rounded-xl p-5 text-white flex items-center justify-between">
          <div>
            <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Sector</p>
            <h2 className="text-xl font-bold mt-0.5">{mySector?.name ?? "Your Sector"}</h2>
            <p className="text-white/70 text-sm mt-0.5">Champion: {mySector?.championName} · {myTerritory?.name} · {rangeMeta.label}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div><p className="text-2xl font-bold">{myAgents.length}</p><p className="text-xs text-white/70">Agents</p></div>
            <div><p className="text-2xl font-bold">{active.length}</p><p className="text-xs text-white/70">Active</p></div>
            <div><p className="text-lg font-bold">{fmtK(floatTot)}</p><p className="text-xs text-white/70">Float (RWF)</p></div>
          </div>
          <button
            onClick={() => navigate(`${import.meta.env.BASE_URL}network/recruitment`)}
            className="bg-white/20 hover:bg-white/30 transition text-white text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2 whitespace-nowrap ml-4"
          >
            <i className="bx bx-user-plus" /> Recruit Agent
          </button>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Active Agents"  value={String(active.length)}       sub={`of ${myAgents.length} total`}      icon="bx bx-group"        bg="bg-green-100 text-green-600"  />
          <Stat label="Sector Float"   value={`RWF ${fmtK(floatTot)}`}    sub="live balance"                        icon="bx bx-wallet"       bg="bg-cyan-100 text-cyan-600"    />
          <Stat label={`${rangeMeta.shortLabel} Volume`} value={`RWF ${fmtK(weekVol)}`} sub={`${weekTx.length} txns`} icon="bx bx-transfer" bg="bg-indigo-100 text-indigo-600"/>
          <Stat label="Low Float"      value={String(lowFloat.length)}     sub="agents below RWF 20k"                icon="bx bx-error-circle" bg="bg-red-100 text-red-600"      />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 dark:border-defaultborder/10">
          {(["overview","agents","float","analytics","reports"] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)}
              className={`px-4 py-2.5 text-sm font-semibold capitalize rounded-t-lg transition-colors ${tab===t?"border-b-2 border-cyan-500 text-cyan-600":"text-gray-500 hover:text-gray-700 dark:text-white/50 dark:hover:text-white/80"}`}>
              {t}
            </button>
          ))}
          {(tab==="reports"||tab==="agents") && (
            <div className="ml-auto flex gap-2 pb-1">
              <button onClick={exportPDF}   className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1"><i className="bx bx-file-pdf"></i>PDF</button>
              <button onClick={exportExcel} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 flex items-center gap-1"><i className="bx bx-spreadsheet"></i>Excel</button>
            </div>
          )}
        </div>

        {/* OVERVIEW */}
        {tab==="overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Weekly Volume — {mySector?.name}</h3>
                <p className="text-xs text-gray-400 mb-4">Completed transactions in sector</p>
                <ReactApexChart type="area" series={[{name:"Volume",data:weeklyData.map(d=>d.vol)}]} options={lineOptions} height={220} />
              </div>
              <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
                <h3 className="font-semibold text-gray-800 dark:text-white mb-1">Agent Status</h3>
                <p className="text-xs text-gray-400 mb-3">Sector breakdown</p>
                <ReactApexChart type="donut" series={[active.length,inactive.length,suspended.length]} options={donutOptions} height={220} />
              </div>
            </div>

            {/* Quick Agent Cards */}
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Agent Snapshot</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {myAgents.map(a=>(
                  <div key={a.id} className="border border-gray-100 dark:border-defaultborder/10 rounded-xl p-3 flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${a.status==="active"?"bg-green-500":a.status==="inactive"?"bg-yellow-500":"bg-red-500"}`}>
                      {a.name.split(" ").map(n=>n[0]).slice(0,2).join("")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-xs font-semibold ${a.floatBalance<20000?"text-red-600":"text-gray-600 dark:text-white/60"}`}>{fmtRWF(a.floatBalance)}</span>
                        <StatusBadge s={a.status} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AGENTS */}
        {tab==="agents" && (
          <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <div className="flex gap-3 mb-4">
              <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="form-control !rounded-lg !py-1.5 !text-sm w-36">
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
              <span className="text-xs text-gray-400 self-center">{filteredAgents.length} agents</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                    <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                    {["Agent","Phone","Status","Float Balance","Total Volume","Txns","Last Active"].map(h=>(
                      <th key={h} className="pb-2 font-semibold text-gray-500 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedAgents.map((a, index)=>(
                    <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safeAgentPage, AGENT_PAGE_SIZE)}</td>
                      <td className="py-3 font-medium text-gray-800 dark:text-white">{a.name}</td>
                      <td className="py-3 text-xs text-gray-400">{a.phone}</td>
                      <td className="py-3"><StatusBadge s={a.status} /></td>
                      <td className="py-3"><span className={`font-semibold ${a.floatBalance<20000?"text-red-600":"text-gray-800 dark:text-white"}`}>{fmtRWF(a.floatBalance)}</span></td>
                      <td className="py-3 font-medium text-gray-700 dark:text-white/80">{fmtRWF(a.totalVolume)}</td>
                      <td className="py-3 text-gray-600">{a.txCount}</td>
                      <td className="py-3 text-xs text-gray-400">{a.lastActive}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={safeAgentPage}
              totalPages={agentTotalPages}
              totalItems={filteredAgents.length}
              pageSize={AGENT_PAGE_SIZE}
              onChange={setAgentPage}
              itemLabel="agents"
            />
          </div>
        )}

        {/* FLOAT */}
        {tab==="float" && (
          <div className="space-y-4">
            {lowFloat.length > 0 && (
              <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <i className="bx bx-error-circle text-red-500 text-xl"></i>
                  <h3 className="font-semibold text-red-700 dark:text-red-400">{lowFloat.length} Low Float {lowFloat.length===1?"Agent":"Agents"}</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {lowFloat.map(a=>(
                    <div key={a.id} className="bg-white dark:bg-bodybg2 rounded-lg px-3 py-2 flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-800 dark:text-white">{a.name}</p>
                      <span className="text-red-600 font-bold text-sm">{fmtRWF(a.floatBalance)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Float Balance by Agent</h3>
              <div className="space-y-4">
                {[...myAgents].sort((a,b)=>b.floatBalance-a.floatBalance).map(a=>{
                  const max = Math.max(...myAgents.map(x=>x.floatBalance), 1);
                  const pct = (a.floatBalance/max)*100;
                  return (
                    <div key={a.id} className="flex items-center gap-3">
                      <div className="w-36 flex-shrink-0">
                        <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.name}</p>
                        <StatusBadge s={a.status} />
                      </div>
                      <div className="flex-1">
                        <div className="h-2.5 bg-gray-100 dark:bg-bodybg rounded-full">
                          <div className={`h-2.5 rounded-full transition-all ${a.floatBalance<20000?"bg-red-400":a.floatBalance<50000?"bg-yellow-400":"bg-cyan-500"}`} style={{width:`${pct}%`}}></div>
                        </div>
                      </div>
                      <span className={`text-sm font-bold w-28 text-right ${a.floatBalance<20000?"text-red-600":"text-gray-800 dark:text-white"}`}>{fmtRWF(a.floatBalance)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {tab==="analytics" && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label:"Today",     txs: todayTx, vol: todayVol },
                { label:"This Week", txs: weekTx,  vol: weekVol  },
                { label:"This Month",txs: monthTx, vol: monthTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0) },
              ].map(({label,txs,vol})=>(
                <div key={label} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm text-center">
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">{label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{fmtRWF(vol)}</p>
                  <p className="text-sm text-gray-500 mt-1">{txs.length} transactions</p>
                  <p className="text-xs text-red-500 mt-0.5">{txs.filter(t=>t.status==="failed").length} failed</p>
                </div>
              ))}
            </div>
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Daily Volume — Last 7 Days</h3>
              <ReactApexChart type="bar" series={[{name:"Volume",data:weeklyData.map(d=>d.vol)}]} options={volBarOptions} height={220} />
            </div>
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
              <h3 className="font-semibold text-gray-800 dark:text-white mb-4">Top Performers</h3>
              <div className="space-y-3">
                {[...myAgents].sort((a,b)=>b.totalVolume-a.totalVolume).map((a,i)=>{
                  const max = myAgents.reduce((m,x)=>Math.max(m,x.totalVolume),1);
                  return (
                    <div key={a.id} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-400 w-6">#{i+1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between mb-0.5">
                          <p className="text-sm font-medium text-gray-800 dark:text-white">{a.name}</p>
                          <span className="text-sm font-bold text-cyan-600">{fmtRWF(a.totalVolume)}</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 dark:bg-bodybg rounded-full">
                          <div className="h-1.5 bg-cyan-500 rounded-full" style={{width:`${(a.totalVolume/max)*100}%`}}></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* REPORTS */}
        {tab==="reports" && (
          <div className="space-y-4">
            <div className="flex gap-2 items-center">
              <span className="text-sm font-semibold text-gray-700 dark:text-white">Period:</span>
              <span className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-cyan-600 text-white">{rangeMeta.label}</span>
              <div className="ml-auto flex gap-2">
                <button onClick={exportPDF}   className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5"><i className="bx bx-file-pdf"></i>PDF</button>
                <button onClick={exportExcel} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 flex items-center gap-1.5"><i className="bx bx-spreadsheet"></i>Excel</button>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {label:"Transactions", value:String(reportTx.length)},
                {label:"Volume",       value:fmtRWF(reportTx.filter(t=>t.status==="completed").reduce((s,t)=>s+t.amount,0))},
                {label:"Failed",       value:String(reportTx.filter(t=>t.status==="failed").length)},
                {label:"Active Agents",value:String(active.length)},
              ].map(c=>(
                <div key={c.label} className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-4 text-center shadow-sm">
                  <p className="text-xs text-gray-400 uppercase tracking-wide">{c.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{c.value}</p>
                </div>
              ))}
            </div>
            <div className="bg-white dark:bg-bodybg2 rounded-xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-defaultborder/10 text-left">
                    <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                    {["ID","Agent","Type","Amount","Status","Date"].map(h=>(
                      <th key={h} className="pb-2 font-semibold text-gray-500 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedReportTx.map((tx, index)=>{
                    const sc: Record<string,string>={completed:"text-green-600 bg-green-50",pending:"text-yellow-600 bg-yellow-50",failed:"text-red-600 bg-red-50"};
                    return (
                      <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                        <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, safeReportPage, REPORT_PAGE_SIZE)}</td>
                        <td className="py-2.5 font-mono text-xs text-gray-400">{tx.id}</td>
                        <td className="py-2.5 font-medium text-gray-800 dark:text-white">{tx.agentName}</td>
                        <td className="py-2.5 text-gray-600">{txTypeLabel[tx.type]}</td>
                        <td className="py-2.5 font-semibold text-gray-800 dark:text-white">{fmtRWF(tx.amount)}</td>
                        <td className="py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${sc[tx.status]}`}>{tx.status}</span></td>
                        <td className="py-2.5 text-xs text-gray-400">{new Date(tx.date).toLocaleString("en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={safeReportPage}
              totalPages={reportTotalPages}
              totalItems={reportTx.length}
              pageSize={REPORT_PAGE_SIZE}
              onChange={setReportPage}
              itemLabel="transactions"
            />
        </div>
        )}

      </div>
    </Fragment>
  );
};

export default SCDashboard;
