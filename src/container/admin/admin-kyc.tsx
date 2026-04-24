import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { AdminDateRangeBar, filterByAdminRange, useAdminDateRange } from "./admin-date-range";
import TablePagination from "../../components/common/table-pagination";

interface KycEntry {
  id:        string;
  userId:    string;
  name:      string;
  role:      string;
  phone:     string;
  submitted: string;
  docType:   string;
  status:    "pending" | "approved" | "rejected";
  note?:     string;
}

const INITIAL: KycEntry[] = [
  { id:"KYC-001", userId:"USR-005", name:"Eva Kanyange",          role:"agent",               phone:"+250788100005", submitted:"2026-04-22 08:30", docType:"National ID",  status:"pending"  },
  { id:"KYC-002", userId:"USR-008", name:"Henry Bizimana",        role:"territory_coordinator",phone:"+250788100008",submitted:"2026-04-21 14:10", docType:"Passport",     status:"pending"  },
  { id:"KYC-003", userId:"USR-009", name:"Isabelle Murekatete",   role:"agent",               phone:"+250788100009", submitted:"2026-04-20 11:00", docType:"National ID",  status:"pending"  },
  { id:"KYC-004", userId:"USR-010", name:"James Hakizimana",      role:"agent",               phone:"+250788100010", submitted:"2026-04-19 09:45", docType:"National ID",  status:"approved", note:"All documents verified" },
  { id:"KYC-005", userId:"USR-011", name:"Josephine Uwineza",     role:"agent",               phone:"+250788100011", submitted:"2026-04-18 16:00", docType:"Driving Lic.", status:"rejected", note:"Document expired" },
  { id:"KYC-006", userId:"USR-012", name:"Patrick Habimana",      role:"sector_champion",     phone:"+250788100012", submitted:"2026-04-17 10:30", docType:"National ID",  status:"pending"  },
  { id:"KYC-007", userId:"USR-013", name:"Vestine Mukamana",      role:"territory_coordinator",phone:"+250788100013",submitted:"2026-04-16 09:00", docType:"Passport",     status:"approved", note:"Background check passed" },
  { id:"KYC-008", userId:"USR-014", name:"Celestin Mugisha",      role:"agent",               phone:"+250788100014", submitted:"2026-04-15 14:20", docType:"National ID",  status:"rejected", note:"Photo mismatch" },
];

const STATUS_BADGE: Record<string, string> = {
  pending:  "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400",
  approved: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  rejected: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
};

const ROLE_DISPLAY: Record<string,string> = {
  agent:"Agent", sector_champion:"Sector Champion", territory_coordinator:"Territory Coordinator",
  finance:"Finance", agent_network_manager:"Network Manager", super_admin:"Super Admin",
};

const PAGE_SIZE = 6;

const AdminKyc: FC = () => {
  const { selectedRange } = useAdminDateRange();
  const [entries, setEntries] = useState<KycEntry[]>(INITIAL);
  const [filter,  setFilter]  = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rejectNote, setRejectNote] = useState("");
  const [rejectId, setRejectId] = useState<string|null>(null);

  const update = (id: string, status: "approved" | "rejected", note?: string) =>
    setEntries(prev => prev.map(e => e.id === id ? { ...e, status, note } : e));

  const scopedEntries = filterByAdminRange(entries, selectedRange, (entry) => entry.submitted);
  const pending  = scopedEntries.filter(e => e.status === "pending").length;
  const approved = scopedEntries.filter(e => e.status === "approved").length;
  const rejected = scopedEntries.filter(e => e.status === "rejected").length;
  const visible = scopedEntries.filter(e =>
    (filter === "all" || e.status === filter) &&
    (!search || e.name.toLowerCase().includes(search.toLowerCase()) || e.userId.toLowerCase().includes(search.toLowerCase()) || e.phone.includes(search)),
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const paged = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleReject = () => {
    if (rejectId) {
      update(rejectId, "rejected", rejectNote || "Rejected by admin");
      setRejectId(null);
      setRejectNote("");
    }
  };

  return (
    <Fragment>
      <Pageheader currentpage="KYC Approvals" activepage="User Management" mainpage="KYC" />

      {/* Reject with note modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h3 className="font-semibold text-gray-900 dark:text-white text-base mb-1">Reject KYC Submission</h3>
            <p className="text-sm text-gray-500 dark:text-white/60 mb-4">Provide a reason (optional — sent to the applicant):</p>
            <textarea
              className="w-full px-3 py-2 border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg text-sm text-gray-800 dark:text-white rounded-xl resize-none h-20 focus:ring-2 focus:ring-red-400/30 outline-none mb-4"
              placeholder="e.g. Document expired, photo mismatch…"
              value={rejectNote}
              onChange={e=>setRejectNote(e.target.value)}
            />
            <div className="flex gap-3">
              <button onClick={()=>{setRejectId(null);setRejectNote("");}} className="flex-1 px-4 py-2 border border-gray-200 dark:border-defaultborder/10 rounded-xl text-sm font-semibold text-gray-600 dark:text-white hover:bg-gray-50">Cancel</button>
              <button onClick={handleReject} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold">Reject</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <AdminDateRangeBar description="Use the shared admin range to review KYC submissions in the same period as the dashboard." />

        {/* Analytics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Pending",  value:pending,  ic:"bx bx-time-five",    bg:"bg-yellow-50 dark:bg-yellow-500/10", c:"text-yellow-600" },
            { label:"Approved", value:approved, ic:"bx bx-check-circle", bg:"bg-green-50 dark:bg-green-500/10",   c:"text-green-600"  },
            { label:"Rejected", value:rejected, ic:"bx bx-x-circle",     bg:"bg-red-50 dark:bg-red-500/10",       c:"text-red-600"    },
            { label:"Total",    value:entries.length, ic:"bx bx-id-card", bg:"bg-blue-50 dark:bg-blue-500/10",   c:"text-blue-600"   },
          ].map(k=>(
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

        {/* Approval rate bar */}
        <div className="bg-white dark:bg-bodybg2 rounded-2xl border border-gray-100 dark:border-defaultborder/10 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white">KYC Decision Breakdown</h3>
            <span className="text-xs text-gray-400">{entries.length - pending} decisions made</span>
          </div>
          <div className="flex h-4 rounded-full overflow-hidden gap-0.5">
            {approved > 0 && <div className="bg-green-500 h-full transition-all" style={{width:`${(approved/entries.length)*100}%`}} title={`Approved: ${approved}`} />}
            {rejected > 0 && <div className="bg-red-500 h-full transition-all" style={{width:`${(rejected/entries.length)*100}%`}} title={`Rejected: ${rejected}`} />}
            {pending > 0  && <div className="bg-yellow-400 h-full transition-all" style={{width:`${(pending/entries.length)*100}%`}} title={`Pending: ${pending}`} />}
          </div>
          <div className="flex gap-4 mt-2 text-xs text-gray-500 dark:text-white/50">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block"/>Approved {approved}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block"/>Rejected {rejected}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block"/>Pending {pending}</span>
          </div>
        </div>

        {/* Filter */}
        <div className="flex items-center justify-between">
          {pending > 0 && <p className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">{pending} submission{pending>1?"s":""} awaiting review</p>}
          <div className="flex gap-1 bg-gray-100 dark:bg-bodybg rounded-xl p-1 ml-auto">
            {(["pending","approved","rejected","all"] as const).map(f=>(
              <button key={f} onClick={()=>setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${filter===f?"bg-white dark:bg-bodybg2 text-indigo-600 shadow-sm":"text-gray-500 dark:text-white/50"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search by name, user ID, or phone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-defaultborder/10 bg-white dark:bg-bodybg2 text-sm text-gray-800 dark:text-white"
          />
        </div>

        {/* Cards */}
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400">
              <i className="bx bx-id-card text-5xl mb-3"></i>
              <p className="text-sm">No submissions in this category</p>
            </div>
          ) : paged.map(e => (
            <div key={e.id} className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                    <i className="bx bx-id-card text-indigo-600 dark:text-indigo-400 text-xl"></i>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{e.name}</p>
                    <p className="text-xs text-gray-400 dark:text-white/40 mt-0.5">
                      {e.userId} · {ROLE_DISPLAY[e.role] ?? e.role} · {e.phone}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-white/40 mt-0.5">
                      Document: <span className="font-medium">{e.docType}</span> · Submitted {e.submitted}
                    </p>
                    {e.note && (
                      <p className="text-xs mt-1 italic text-gray-400">{e.note}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_BADGE[e.status]}`}>{e.status}</span>
                  {e.status === "pending" && (
                    <>
                      <button onClick={()=>update(e.id,"approved","All documents verified")}
                        className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition">Approve</button>
                      <button onClick={()=>setRejectId(e.id)}
                        className="px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold rounded-lg transition dark:bg-red-500/20 dark:text-red-400">Reject</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          totalItems={visible.length}
          pageSize={PAGE_SIZE}
          onChange={setPage}
          itemLabel="KYC submissions"
        />
      </div>
    </Fragment>
  );
};

export default AdminKyc;
