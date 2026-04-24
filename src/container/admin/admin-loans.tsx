import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore, fmtRWF } from "../../store/demoStore";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { pdfHeader, pdfSummaryBox, pdfTable, pdfFooters } from "../../lib/pdfUtils";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

interface Loan {
  id:        string;
  agentId:   string;
  agentName: string;
  amount:    number;
  purpose:   string;
  appliedAt: string;
  dueDate:   string;
  status:    "pending" | "approved" | "rejected" | "repaid" | "overdue";
  repaidAmt?: number;
}

const INITIAL_LOANS: Loan[] = [
  { id:"LN-001", agentId:"AGT-003", agentName:"Eric Ndayishimiye",       amount:200000, purpose:"Float top-up",         appliedAt:"2026-04-22 09:00", dueDate:"2026-05-22", status:"pending"                },
  { id:"LN-002", agentId:"AGT-015", agentName:"Celestin Mugisha",        amount:150000, purpose:"Mobile money float",   appliedAt:"2026-04-21 14:00", dueDate:"2026-05-21", status:"approved"               },
  { id:"LN-003", agentId:"AGT-007", agentName:"Fidele Nzeyimana",        amount:300000, purpose:"Business expansion",   appliedAt:"2026-04-20 10:30", dueDate:"2026-05-20", status:"approved"               },
  { id:"LN-004", agentId:"AGT-001", agentName:"Jean Bosco Niyonzima",    amount:100000, purpose:"Operational expenses", appliedAt:"2026-04-18 16:00", dueDate:"2026-05-18", status:"rejected"               },
  { id:"LN-005", agentId:"AGT-022", agentName:"Immaculee Ndahimana",     amount:250000, purpose:"Float top-up",         appliedAt:"2026-04-15 08:30", dueDate:"2026-05-15", status:"repaid",   repaidAmt:250000 },
  { id:"LN-006", agentId:"AGT-019", agentName:"Samuel Nshimiyimana",     amount:500000, purpose:"Large float need",     appliedAt:"2026-04-10 10:00", dueDate:"2026-04-20", status:"overdue"                },
  { id:"LN-007", agentId:"AGT-004", agentName:"Diane Ishimwe",           amount:180000, purpose:"Equipment purchase",   appliedAt:"2026-04-08 12:00", dueDate:"2026-05-08", status:"approved"               },
  { id:"LN-008", agentId:"AGT-013", agentName:"Theogene Ntaganira",      amount:120000, purpose:"Seasonal float",       appliedAt:"2026-04-05 09:00", dueDate:"2026-05-05", status:"repaid",   repaidAmt:120000 },
];

const STATUS_BADGE: Record<string, string> = {
  pending:  "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  repaid:   "bg-blue-100 text-blue-700",
  overdue:  "bg-orange-100 text-orange-700",
};

const PAGE_SIZE = 8;

const AdminLoans: FC = () => {
  const { state } = useDemoStore();
  const { selectedRange } = useAdminDateRange();
  const { agents, sectors } = state;

  const [loans,  setLoans]  = useState<Loan[]>(INITIAL_LOANS);
  const [filter, setFilter] = useState<"all" | Loan["status"]>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const scopedLoans = useMemo(
    () => filterByAdminRange(loans, selectedRange, (loan) => loan.appliedAt),
    [loans, selectedRange],
  );

  const update = (id: string, status: "approved" | "rejected") =>
    setLoans(prev => prev.map(l => l.id === id ? { ...l, status } : l));

  const markRepaid = (id: string) =>
    setLoans(prev => prev.map(l => l.id === id ? { ...l, status: "repaid", repaidAmt: l.amount } : l));

  const visible    = scopedLoans.filter(l =>
    (filter === "all" || l.status === filter) &&
    (!search || l.id.toLowerCase().includes(search.toLowerCase()) || l.agentName.toLowerCase().includes(search.toLowerCase()) || l.purpose.toLowerCase().includes(search.toLowerCase())),
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const paged = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pending    = scopedLoans.filter(l => l.status === "pending");
  const approved   = scopedLoans.filter(l => l.status === "approved" || l.status === "overdue");
  const overdue    = scopedLoans.filter(l => l.status === "overdue");
  const repaid     = scopedLoans.filter(l => l.status === "repaid");
  const outstanding = approved.reduce((s,l) => s+l.amount, 0);
  const overdueAmt  = overdue.reduce((s,l) => s+l.amount, 0);
  const repaidTotal = repaid.reduce((s,l) => s+(l.repaidAmt??0), 0);

  /* by purpose breakdown */
  const byPurpose = useMemo(() => {
    const m: Record<string,{count:number,vol:number}> = {};
    scopedLoans.forEach(l=>{
      if(!m[l.purpose]) m[l.purpose]={count:0,vol:0};
      m[l.purpose].count++; m[l.purpose].vol+=l.amount;
    });
    return Object.entries(m).map(([p,d])=>({purpose:p,...d})).sort((a,b)=>b.vol-a.vol);
  },[scopedLoans]);

  const exportPDF = () => {
    const doc = new jsPDF();
    let y = pdfHeader(doc, "Loan Management Report", [
      `Filter: ${filter}  ·  Records: ${scopedLoans.length}`,
    ]);

    y = pdfSummaryBox(doc, y, [
      { label: "Pending",         value: String(pending.length) },
      { label: "Approved / Active", value: String(approved.length) },
      { label: "Overdue",         value: String(overdue.length) },
      { label: "Repaid",          value: String(repaid.length) },
      { label: "Outstanding",     value: fmtRWF(outstanding) },
      { label: "Repaid Total",    value: fmtRWF(repaidTotal) },
    ], 3);

    pdfTable(doc, {
      startY: y,
      head: [["#", "Loan ID", "Agent", "Agent ID", "Sector", "Amount (RWF)", "Purpose", "Applied", "Due Date", "Status"]],
      body: scopedLoans.map((l, i) => {
        const ag  = agents.find(a => a.id === l.agentId);
        const sec = ag ? sectors.find(s => s.id === ag.sectorId) : null;
        return [
          i + 1,
          l.id,
          l.agentName,
          l.agentId,
          sec?.name ?? "—",
          fmtRWF(l.amount),
          l.purpose,
          l.appliedAt,
          l.dueDate,
          l.status,
        ];
      }),
      columnStyles: {
        0: { cellWidth: 8 },
        5: { halign: "right" },
      },
    });

    pdfFooters(doc);
    doc.save(`loan-report-${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportExcel = () => {
    const rows = scopedLoans.map(l=>({
      "ID":l.id,"Agent":l.agentName,"AgentID":l.agentId,
      "Amount (RWF)":l.amount,"Purpose":l.purpose,
      "Applied":l.appliedAt,"Due":l.dueDate,"Status":l.status,
      "Repaid (RWF)":l.repaidAmt??0,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),"Loans");
    XLSX.writeFile(wb,"loan-report.xlsx");
  };

  return (
    <Fragment>
      <Pageheader currentpage="Loan Management" activepage="Finance" mainpage="Loans" />

      <div className="space-y-5">
        <AdminDateRangeBar description="Use the shared admin range to review loan applications and repayment activity." />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Pending",     value:pending.length,  ic:"bx bx-time-five",    bg:"bg-yellow-50 dark:bg-yellow-500/10", c:"text-yellow-600" },
            { label:"Outstanding", value:fmtRWF(outstanding), ic:"bx bx-wallet-alt",bg:"bg-purple-50 dark:bg-purple-500/10",c:"text-purple-600"  },
            { label:"Overdue",     value:fmtRWF(overdueAmt), ic:"bx bx-alarm-exclamation",bg:"bg-orange-50 dark:bg-orange-500/10",c:"text-orange-600" },
            { label:"Repaid Total",value:fmtRWF(repaidTotal),ic:"bx bx-check-double",bg:"bg-green-50 dark:bg-green-500/10", c:"text-green-600"  },
          ].map(k=>(
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center ${k.c}`}>
                <i className={`${k.ic} text-lg`}></i>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Overdue alert */}
        {overdue.length > 0 && (
          <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20 rounded-2xl p-4 flex items-center gap-3">
            <i className="bx bx-alarm-exclamation text-orange-600 text-2xl flex-shrink-0"></i>
            <div>
              <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">{overdue.length} loan{overdue.length>1?"s":""} overdue — {fmtRWF(overdueAmt)} at risk</p>
              <p className="text-xs text-orange-600/80 dark:text-orange-400/70 mt-0.5">Review and contact agents immediately</p>
            </div>
          </div>
        )}

        {/* Purpose breakdown */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Loan Purpose Breakdown</h3>
          <div className="space-y-2">
            {byPurpose.map(p=>{
              const pct = outstanding+repaidTotal>0?Math.round(p.vol/(loans.reduce((s,l)=>s+l.amount,0))*100):0;
              return (
                <div key={p.purpose}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-700 dark:text-white/70 font-medium">{p.purpose}</span>
                    <span className="text-gray-400">{p.count} loans · {fmtRWF(p.vol)}</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-bodybg rounded-full h-1.5">
                    <div className="bg-indigo-500 h-1.5 rounded-full" style={{width:`${pct}%`}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter + export */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-1 bg-gray-100 dark:bg-bodybg rounded-xl p-1">
            {(["pending","approved","overdue","repaid","rejected","all"] as const).map(f=>(
              <button key={f} onClick={()=>setFilter(f)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${filter===f?"bg-white dark:bg-bodybg2 text-indigo-600 shadow-sm":"text-gray-500 dark:text-white/50"}`}>
                {f}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={exportPDF} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5">
              <i className="bx bx-file-pdf" /> PDF
            </button>
            <button onClick={exportExcel} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 flex items-center gap-1.5">
              <i className="bx bx-spreadsheet" /> Excel
            </button>
          </div>
        </div>

        <div className="relative">
          <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search by loan ID, agent, or purpose..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white"
          />
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-bodybg border-b border-gray-100 dark:border-defaultborder/10">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Loan ID","Agent","Sector","Amount","Purpose","Applied","Due","Status","Actions"].map(h=>(
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-white/50 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-defaultborder/5">
                {visible.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-12 text-gray-400 text-sm">No loans in this category</td></tr>
                ) : paged.map((l,index) => {
                  const ag = agents.find(a=>a.id===l.agentId);
                  const sec = ag ? sectors.find(s=>s.id===ag.sectorId) : null;
                  return (
                    <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-bodybg transition">
                      <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index,page,PAGE_SIZE)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-400">{l.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white whitespace-nowrap">{l.agentName}</p>
                        <p className="text-xs text-gray-400 font-mono">{l.agentId}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-white/50 text-xs">{sec?.name??"—"}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white whitespace-nowrap">{fmtRWF(l.amount)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-white/70 max-w-[140px] truncate">{l.purpose}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{l.appliedAt}</td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap font-medium ${l.status==="overdue"?"text-orange-600":l.status==="approved"&&new Date(l.dueDate)<new Date()?"text-red-500":"text-gray-400"}`}>{l.dueDate}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[l.status]}`}>{l.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 flex-wrap">
                          {l.status === "pending" && (
                            <>
                              <button onClick={()=>update(l.id,"approved")} className="text-xs text-green-600 font-semibold hover:underline">Approve</button>
                              <button onClick={()=>update(l.id,"rejected")} className="text-xs text-red-500 font-semibold hover:underline">Reject</button>
                            </>
                          )}
                          {(l.status === "approved" || l.status === "overdue") && (
                            <button onClick={()=>markRepaid(l.id)} className="text-xs text-blue-600 font-semibold hover:underline">Mark Repaid</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          totalItems={visible.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
          itemLabel="loans"
        />
      </div>
    </Fragment>
  );
};

export default AdminLoans;
