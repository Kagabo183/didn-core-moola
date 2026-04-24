import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { pdfHeader, pdfSummaryBox, pdfSection, pdfTable, pdfFooters } from "../../lib/pdfUtils";
import { AdminDateRangeBar, filterByAdminRange, getRangeMeta, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

const TX_TYPE_LABEL: Record<string, string> = {
  cash_in:"Cash In", cash_out:"Cash Out", float_purchase:"Float Purchase",
  float_loan:"Float Loan", float_distribution:"Distribution",
};

const TOP_AGENTS_PAGE_SIZE = 6;
const TX_PAGE_SIZE = 12;

const AdminReports: FC = () => {
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const { agents, sectors, territories, transactions } = state;
  const [terFlt, setTerFlt] = useState("all");
  const [topAgentsSearch, setTopAgentsSearch] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [topAgentsPage, setTopAgentsPage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const rangeMeta = getRangeMeta(selectedRange);
  const periodTx = useMemo(
    () => filterByAdminRange(transactions, selectedRange, (transaction) => transaction.date),
    [transactions, selectedRange],
  );
  const filtered  = terFlt === "all" ? periodTx : periodTx.filter(t=>t.territoryId===terFlt);

  const completed = filtered.filter(t=>t.status==="completed");
  const failed    = filtered.filter(t=>t.status==="failed");
  const pending   = filtered.filter(t=>t.status==="pending");
  const volume    = completed.reduce((s,t)=>s+t.amount,0);
  const cashIn    = completed.filter(t=>t.type==="cash_in").reduce((s,t)=>s+t.amount,0);
  const cashOut   = completed.filter(t=>t.type==="cash_out").reduce((s,t)=>s+t.amount,0);
  const floatTotal= useMemo(() => {
    const agentIds = new Set(filtered.map((transaction) => transaction.agentId));
    return agents.filter((agent) => agentIds.has(agent.id)).reduce((sum, agent) => sum + agent.floatBalance, 0);
  }, [agents, filtered]);
  const successPct= filtered.length ? Math.round(completed.length/filtered.length*100) : 0;

  /* top 10 agents in period */
  const topAgents = useMemo(() => {
    const vol: Record<string,{name:string,vol:number,count:number}> = {};
    completed.forEach(t => {
      if (!vol[t.agentId]) vol[t.agentId] = {name:t.agentName,vol:0,count:0};
      vol[t.agentId].vol   += t.amount;
      vol[t.agentId].count += 1;
    });
    return Object.entries(vol)
      .map(([id,d])=>({id,...d}))
      .sort((a,b)=>b.vol-a.vol)
      .slice(0,10);
  }, [completed]);
  const filteredTopAgents = useMemo(() => {
    const term = topAgentsSearch.trim().toLowerCase();
    if (!term) return topAgents;
    return topAgents.filter((agent) => {
      const sourceAgent = agents.find((item) => item.id === agent.id);
      const sectorName = sourceAgent ? sectors.find((sector) => sector.id === sourceAgent.sectorId)?.name ?? "" : "";
      return (
        agent.id.toLowerCase().includes(term) ||
        agent.name.toLowerCase().includes(term) ||
        sectorName.toLowerCase().includes(term)
      );
    });
  }, [agents, sectors, topAgents, topAgentsSearch]);
  const topAgentsTotalPages = Math.max(1, Math.ceil(filteredTopAgents.length / TOP_AGENTS_PAGE_SIZE));
  const pagedTopAgents = filteredTopAgents.slice((topAgentsPage - 1) * TOP_AGENTS_PAGE_SIZE, topAgentsPage * TOP_AGENTS_PAGE_SIZE);

  const filteredTransactions = useMemo(() => {
    const term = txSearch.trim().toLowerCase();
    if (!term) return filtered;
    return filtered.filter((transaction) => {
      const sectorName = sectors.find((sector) => sector.id === transaction.sectorId)?.name ?? "";
      return (
        transaction.id.toLowerCase().includes(term) ||
        transaction.agentName.toLowerCase().includes(term) ||
        sectorName.toLowerCase().includes(term) ||
        (TX_TYPE_LABEL[transaction.type] ?? transaction.type).toLowerCase().includes(term) ||
        transaction.status.toLowerCase().includes(term)
      );
    });
  }, [filtered, sectors, txSearch]);
  const txTotalPages = Math.max(1, Math.ceil(filteredTransactions.length / TX_PAGE_SIZE));
  const pagedTransactions = filteredTransactions.slice((txPage - 1) * TX_PAGE_SIZE, txPage * TX_PAGE_SIZE);

  /* volume by type */
  const typeBreakdown = useMemo(() => {
    const m: Record<string,number> = {};
    completed.forEach(t => { m[t.type] = (m[t.type]||0)+t.amount; });
    return Object.entries(m).map(([type,vol])=>({type,vol})).sort((a,b)=>b.vol-a.vol);
  }, [completed]);

  /* daily volume for bar chart (7 or 30 days) */
  const days = selectedRange === "daily" ? 1 : selectedRange === "weekly" ? 7 : selectedRange === "monthly" ? 30 : selectedRange === "quarterly" ? 90 : 365;
  const dailyBars = useMemo(() => {
    const buckets: Record<string,number> = {};
    for (let i = days-1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
      buckets[d.toDateString()] = 0;
    }
    completed.forEach(t => {
      const key = new Date(t.date).toDateString();
      if (key in buckets) buckets[key] += t.amount;
    });
    return Object.entries(buckets).map(([day,vol])=>({
      day: new Date(day).toLocaleDateString("en",{month:"short",day:"numeric"}),
      vol,
    }));
  }, [completed, days]);

  const maxBar = Math.max(...dailyBars.map(d=>d.vol), 1);

  /* territory performance */
  const terStats = useMemo(() => territories.map(ter => {
    const terTx = completed.filter(t=>t.territoryId===ter.id);
    const terVol = terTx.reduce((s,t)=>s+t.amount,0);
    const terAgents = agents.filter(a=>a.territoryId===ter.id);
    return { ...ter, vol:terVol, count:terTx.length, agents:terAgents.length };
  }).sort((a,b)=>b.vol-a.vol), [territories, completed, agents]);

  const exportPDF = () => {
    const doc = new jsPDF();
    const terName = terFlt === "all" ? "All Territories" : (territories.find(t => t.id === terFlt)?.name ?? terFlt);
    let y = pdfHeader(doc, "System Report", [
      `Period: ${rangeMeta.label}  ·  Territory: ${terName}`,
    ]);

    y = pdfSummaryBox(doc, y, [
      { label: "Total Volume",    value: fmtRWF(volume) },
      { label: "Cash In",         value: fmtRWF(cashIn) },
      { label: "Cash Out",        value: fmtRWF(cashOut) },
      { label: "Transactions",    value: String(filtered.length) },
      { label: "Success Rate",    value: `${successPct}%` },
      { label: "Network Float",   value: fmtRWF(floatTotal) },
    ], 3);

    y = pdfSection(doc, y, "Top Agents by Volume");
    pdfTable(doc, {
      startY: y,
      head: [["Rank", "Agent ID", "Agent Name", "Sector", "Volume (RWF)", "Transactions", "Status"]],
      body: topAgents.map((a, i) => {
        const ag  = agents.find(ag => ag.id === a.id);
        const sec = ag ? sectors.find(s => s.id === ag.sectorId) : null;
        return [
          i + 1,
          a.id,
          a.name,
          sec?.name ?? "—",
          fmtRWF(a.vol),
          a.count,
          ag?.status ?? "—",
        ];
      }),
      columnStyles: { 4: { halign: "right" }, 5: { halign: "right" } },
    });

    y = (doc as any).lastAutoTable.finalY + 10;
    if (y > 250) { doc.addPage(); y = 20; }

    y = pdfSection(doc, y, "Territory Performance");
    pdfTable(doc, {
      startY: y,
      head: [["Territory", "Coordinator", "Agents", "Transactions", "Volume (RWF)"]],
      body: terStats.map(t => [
        t.name,
        t.coordinatorName,
        t.agents,
        t.count,
        fmtRWF(t.vol),
      ]),
      columnStyles: { 4: { halign: "right" } },
    });

    pdfFooters(doc);
    doc.save(`system-report-${selectedRange}-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportExcel = () => {
    const txRows = filtered.map(t=>({
      "ID":t.id, "Agent":t.agentName,
      "Sector":sectors.find(s=>s.id===t.sectorId)?.name??"",
      "Territory":territories.find(t2=>t2.id===t.territoryId)?.name??"",
      "Type":TX_TYPE_LABEL[t.type]??t.type,
      "Amount (RWF)":t.amount, "Status":t.status,
      "Date":new Date(t.date).toLocaleString(),
    }));
    const agentRows = agents.map(a=>({
      "ID":a.id,"Name":a.name,"Phone":a.phone,
      "Sector":sectors.find(s=>s.id===a.sectorId)?.name??"",
      "Territory":territories.find(t=>t.id===a.territoryId)?.name??"",
      "Status":a.status,"Float (RWF)":a.floatBalance,
      "Total Volume (RWF)":a.totalVolume,"Txns":a.txCount,"Joined":a.joinDate,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(txRows),"Transactions");
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(agentRows),"Agents");
    XLSX.writeFile(wb,`system-report-${selectedRange}.xlsx`);
  };

  return (
    <Fragment>
      <Pageheader currentpage="Reports" activepage="Finance" mainpage="System Reports" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Keep system reports aligned with the same admin date range used across the dashboard." />

        {/* Controls */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-gray-700 dark:text-white">Period:</span>
          <span className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white">{rangeMeta.label}</span>
          <select value={terFlt} onChange={e=>{setTerFlt(e.target.value);setTopAgentsPage(1);setTxPage(1);}}
            className="ml-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg text-sm text-gray-700 dark:text-white outline-none">
            <option value="all">All Territories</option>
            {territories.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <div className="ml-auto flex gap-2">
            <button onClick={exportPDF} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-1.5">
              <i className="bx bx-file-pdf" /> PDF
            </button>
            <button onClick={exportExcel} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 flex items-center gap-1.5">
              <i className="bx bx-spreadsheet" /> Excel
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {[
            { label:"Total Volume",  value:fmtRWF(volume),             ic:"bx bx-transfer-alt",    bg:"bg-blue-50 dark:bg-blue-500/10",    c:"text-blue-600"    },
            { label:"Cash In",       value:fmtRWF(cashIn),             ic:"bx bx-log-in-circle",   bg:"bg-green-50 dark:bg-green-500/10",  c:"text-green-600"   },
            { label:"Cash Out",      value:fmtRWF(cashOut),            ic:"bx bx-log-out-circle",  bg:"bg-red-50 dark:bg-red-500/10",      c:"text-red-600"     },
            { label:"Transactions",  value:filtered.length,            ic:"bx bx-list-ul",         bg:"bg-purple-50 dark:bg-purple-500/10",c:"text-purple-600"  },
            { label:"Success Rate",  value:`${successPct}%`,           ic:"bx bx-check-shield",    bg:"bg-emerald-50 dark:bg-emerald-500/10",c:"text-emerald-600"},
            { label:"Network Float", value:fmtRWF(floatTotal),         ic:"bx bx-wallet-alt",      bg:"bg-indigo-50 dark:bg-indigo-500/10",c:"text-indigo-600"  },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4`}>
              <div className={`w-8 h-8 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center mb-2 ${k.c}`}>
                <i className={`${k.ic} text-base`}></i>
              </div>
              <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
              <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Status split */}
        <div className="grid grid-cols-3 gap-4">
          {[
            {label:"Completed",val:completed.length,pct:successPct,     bg:"bg-green-50 dark:bg-green-500/10",   c:"text-green-600"},
            {label:"Pending",  val:pending.length,  pct:filtered.length?Math.round(pending.length/filtered.length*100):0, bg:"bg-yellow-50 dark:bg-yellow-500/10",c:"text-yellow-600"},
            {label:"Failed",   val:failed.length,   pct:filtered.length?Math.round(failed.length/filtered.length*100):0,  bg:"bg-red-50 dark:bg-red-500/10",      c:"text-red-600"},
          ].map(k=>(
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 text-center`}>
              <p className={`text-2xl font-bold ${k.c}`}>{k.val}</p>
              <p className="text-xs font-semibold text-gray-600 dark:text-white/60 mt-0.5">{k.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{k.pct}% of total</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-5">

          {/* Daily volume chart */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-sm text-gray-800 dark:text-white mb-4">Volume Over Time</h3>
            <div className="flex items-end gap-1 h-32 overflow-x-auto">
              {dailyBars.map(d=>(
                <div key={d.day} className="flex flex-col items-center gap-1 flex-shrink-0" style={{minWidth: days>10?"20px":"auto",flex:days<=10?"1":"none"}}>
                  <div
                    className="w-full bg-indigo-500 dark:bg-indigo-600 rounded-t-sm hover:bg-indigo-600 transition-all"
                    style={{height:`${Math.max((d.vol/maxBar)*100,2)}%`,minHeight:"3px"}}
                    title={fmtRWF(d.vol)}
                  />
                  {(days <= 10 || selectedRange === "yearly") && <span className="text-xs text-gray-400">{d.day}</span>}
                </div>
              ))}
            </div>
          </div>

          {/* By-type breakdown */}
          <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
            <h3 className="font-semibold text-sm text-gray-800 dark:text-white mb-4">Volume by Transaction Type</h3>
            <div className="space-y-3">
              {typeBreakdown.map(b=>{
                const pct = volume ? Math.round(b.vol/volume*100) : 0;
                return (
                  <div key={b.type}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-700 dark:text-white/70 font-medium">{TX_TYPE_LABEL[b.type]??b.type}</span>
                      <span className="text-gray-400">{fmtRWF(b.vol)} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-2">
                      <div className="bg-indigo-500 h-2 rounded-full" style={{width:`${pct}%`}} />
                    </div>
                  </div>
                );
              })}
              {typeBreakdown.length===0&&<p className="text-sm text-gray-400 py-6 text-center">No transactions in this period</p>}
            </div>
          </div>
        </div>

        {/* Territory performance */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <h3 className="font-semibold text-sm text-gray-800 dark:text-white mb-4">Territory Performance</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {terStats.map(t=>(
              <div key={t.id} className="border border-gray-100 dark:border-defaultborder/10 rounded-xl p-4">
                <p className="font-semibold text-gray-800 dark:text-white text-sm mb-1">{t.name}</p>
                <p className="text-xs text-gray-400 mb-3">{t.coordinatorName}</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-base font-bold text-indigo-600">{t.agents}</p>
                    <p className="text-xs text-gray-400">Agents</p>
                  </div>
                  <div>
                    <p className="text-base font-bold text-green-600">{t.count}</p>
                    <p className="text-xs text-gray-400">Txns</p>
                  </div>
                  <div>
                    <p className="text-base font-bold text-gray-800 dark:text-white">{fmtRWF(t.vol)}</p>
                    <p className="text-xs text-gray-400">Volume</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top agents table */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold text-sm text-gray-800 dark:text-white">Top Agents by Volume</h3>
            <div className="relative w-full max-w-xs">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                value={topAgentsSearch}
                onChange={(event) => { setTopAgentsSearch(event.target.value); setTopAgentsPage(1); }}
                placeholder="Search ID, name, or sector..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-xs text-gray-800 dark:text-white"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-defaultborder/10">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Agent","Volume","Transactions","Float Balance","Sector","Status"].map(h=>(
                    <th key={h} className="pb-2 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedTopAgents.map((a,index) => {
                  const ag = agents.find(ag=>ag.id===a.id);
                  const sec = ag ? sectors.find(s=>s.id===ag.sectorId) : null;
                  return (
                    <tr key={a.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,topAgentsPage,TOP_AGENTS_PAGE_SIZE)}</td>
                      <td className="py-3">
                        <p className="font-medium text-gray-800 dark:text-white">{a.name}</p>
                        <p className="text-xs text-gray-400 font-mono">{a.id}</p>
                      </td>
                      <td className="py-3 font-semibold text-gray-800 dark:text-white">{fmtRWF(a.vol)}</td>
                      <td className="py-3 text-gray-600 dark:text-white/70">{a.count}</td>
                      <td className="py-3 text-gray-600 dark:text-white/70">{ag ? fmtRWF(ag.floatBalance) : "—"}</td>
                      <td className="py-3 text-gray-500 dark:text-white/50 text-xs">{sec?.name ?? "—"}</td>
                      <td className="py-3">
                        {ag && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ag.status==="active"?"bg-green-100 text-green-700":ag.status==="suspended"?"bg-red-100 text-red-700":"bg-gray-100 text-gray-600"}`}>{ag.status}</span>}
                      </td>
                    </tr>
                  );
                })}
                {filteredTopAgents.length===0&&(
                  <tr><td colSpan={7} className="py-10 text-center text-gray-400 text-sm">No agents match your search.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={topAgentsPage}
            totalPages={topAgentsTotalPages}
            totalItems={filteredTopAgents.length}
            pageSize={TOP_AGENTS_PAGE_SIZE}
            onChange={setTopAgentsPage}
            itemLabel="top agents"
          />
        </div>

        {/* Recent transactions */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold text-sm text-gray-800 dark:text-white">All Transactions</h3>
            <div className="relative w-full max-w-xs">
              <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                value={txSearch}
                onChange={(event) => { setTxSearch(event.target.value); setTxPage(1); }}
                placeholder="Search ID, agent, type, status..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-xs text-gray-800 dark:text-white"
              />
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-defaultborder/10">
                <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                {["ID","Agent","Sector","Type","Amount","Status","Date"].map(h=>(
                  <th key={h} className="pb-2 text-left text-xs font-semibold text-gray-500 dark:text-white/50">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedTransactions.map((tx,index)=>{
                const sec = sectors.find(s=>s.id===tx.sectorId);
                const sc: Record<string,string> = { completed:"text-green-600 bg-green-50", pending:"text-yellow-600 bg-yellow-50", failed:"text-red-600 bg-red-50" };
                return (
                  <tr key={tx.id} className="border-b border-gray-50 dark:border-defaultborder/5 hover:bg-gray-50 dark:hover:bg-bodybg">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,txPage,TX_PAGE_SIZE)}</td>
                    <td className="py-2.5 font-mono text-xs text-gray-400">{tx.id}</td>
                    <td className="py-2.5 font-medium text-gray-800 dark:text-white">{tx.agentName}</td>
                    <td className="py-2.5 text-xs text-gray-500">{sec?.name??"—"}</td>
                    <td className="py-2.5 text-gray-600 dark:text-white/70">{TX_TYPE_LABEL[tx.type]??tx.type}</td>
                    <td className="py-2.5 font-semibold text-gray-800 dark:text-white">{fmtRWF(tx.amount)}</td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${sc[tx.status]??"bg-gray-100 text-gray-600"}`}>{tx.status}</span>
                    </td>
                    <td className="py-2.5 text-xs text-gray-400">
                      {new Date(tx.date).toLocaleString("en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}
                    </td>
                  </tr>
                );
              })}
              {filteredTransactions.length===0&&(
                <tr><td colSpan={8} className="py-10 text-center text-gray-400 text-sm">No transactions for this period.</td></tr>
              )}
            </tbody>
          </table>
          <TablePagination
            page={txPage}
            totalPages={txTotalPages}
            totalItems={filteredTransactions.length}
            pageSize={TX_PAGE_SIZE}
            onChange={setTxPage}
            itemLabel="transactions"
          />
        </div>

      </div>
    </Fragment>
  );
};

export default AdminReports;
