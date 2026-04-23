/**
 * ADMIN — LOAN MANAGEMENT
 *
 * Loan applications and approvals for agents.
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

interface Loan {
  id:        string;
  agentId:   string;
  agentName: string;
  amount:    number;
  purpose:   string;
  appliedAt: string;
  dueDate:   string;
  status:    "pending" | "approved" | "rejected" | "repaid";
}

const fmtRWF = (n: number) => `RWF ${n.toLocaleString()}`;

const INITIAL_LOANS: Loan[] = [
  { id:"LN-001", agentId:"AGT-003", agentName:"Carol Uwera",           amount:200000, purpose:"Float top-up",        appliedAt:"2026-04-22 09:00", dueDate:"2026-05-22", status:"pending"  },
  { id:"LN-002", agentId:"AGT-015", agentName:"Patrick Habimana",      amount:150000, purpose:"Mobile money float",  appliedAt:"2026-04-21 14:00", dueDate:"2026-05-21", status:"approved" },
  { id:"LN-003", agentId:"AGT-007", agentName:"Grace Mukasine",        amount:300000, purpose:"Business expansion",  appliedAt:"2026-04-20 10:30", dueDate:"2026-05-20", status:"approved" },
  { id:"LN-004", agentId:"AGT-011", agentName:"Jean Bosco Niyonzima",  amount:100000, purpose:"Operational expenses", appliedAt:"2026-04-18 16:00", dueDate:"2026-05-18", status:"rejected" },
  { id:"LN-005", agentId:"AGT-009", agentName:"Isabelle Murekatete",   amount:250000, purpose:"Float top-up",        appliedAt:"2026-04-15 08:30", dueDate:"2026-05-15", status:"repaid"   },
];

const STATUS_BADGE: Record<string, string> = {
  pending:  "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  repaid:   "bg-blue-100 text-blue-700",
};

const AdminLoans: FC = () => {
  const [loans,    setLoans]  = useState<Loan[]>(INITIAL_LOANS);
  const [filter,   setFilter] = useState<"all" | Loan["status"]>("all");

  const update = (id: string, status: "approved" | "rejected") =>
    setLoans(prev => prev.map(l => l.id === id ? { ...l, status } : l));

  const visible  = loans.filter(l => filter === "all" || l.status === filter);
  const totalOut = loans.filter(l => l.status === "approved").reduce((s, l) => s + l.amount, 0);
  const pending  = loans.filter(l => l.status === "pending").length;

  return (
    <Fragment>
      <Pageheader currentpage="Loans" activepage="Finance" mainpage="Loans" />

      <div className="p-4 md:p-6 space-y-5">

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Pending",    value: loans.filter(l => l.status === "pending").length,  ic:"bx bx-time-five",        bg:"bg-yellow-50 dark:bg-yellow-500/10", c:"text-yellow-600" },
            { label:"Approved",   value: loans.filter(l => l.status === "approved").length, ic:"bx bx-check-circle",     bg:"bg-green-50 dark:bg-green-500/10",  c:"text-green-600"  },
            { label:"Repaid",     value: loans.filter(l => l.status === "repaid").length,   ic:"bx bx-check-double",     bg:"bg-blue-50 dark:bg-blue-500/10",    c:"text-blue-600"   },
            { label:"Outstanding",value: fmtRWF(totalOut),                                  ic:"bx bx-wallet-alt",       bg:"bg-purple-50 dark:bg-purple-500/10",c:"text-purple-600" },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center ${k.c}`}>
                <i className={`${k.ic} text-lg`}></i>
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex items-center justify-between">
          {pending > 0 && (
            <p className="text-sm text-yellow-600 dark:text-yellow-400">{pending} application{pending > 1 ? "s" : ""} awaiting review</p>
          )}
          <div className="flex gap-1 bg-gray-100 dark:bg-zinc-800 rounded-xl p-1 ml-auto">
            {(["pending","approved","rejected","repaid","all"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${filter === f ? "bg-white dark:bg-zinc-700 text-blue-600 shadow-sm" : "text-gray-500 dark:text-zinc-400"}`}>{f}</button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["Loan ID","Agent","Amount","Purpose","Applied","Due","Status","Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {visible.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-gray-400 text-sm">No loans in this category</td></tr>
                ) : visible.map((l, index) => (
                  <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{l.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 dark:text-white whitespace-nowrap">{l.agentName}</p>
                      <p className="text-xs text-gray-400 dark:text-zinc-500">{l.agentId}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white whitespace-nowrap">{fmtRWF(l.amount)}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 max-w-[160px] truncate">{l.purpose}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 text-xs whitespace-nowrap">{l.appliedAt}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 text-xs whitespace-nowrap">{l.dueDate}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[l.status]}`}>{l.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {l.status === "pending" && (
                        <div className="flex gap-2">
                          <button onClick={() => update(l.id, "approved")} className="text-xs text-green-600 font-semibold hover:underline">Approve</button>
                          <button onClick={() => update(l.id, "rejected")} className="text-xs text-red-500 font-semibold hover:underline">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AdminLoans;
