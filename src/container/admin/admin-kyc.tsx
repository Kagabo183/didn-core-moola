/**
 * ADMIN — KYC APPROVAL
 *
 * Queue of KYC submissions awaiting review.
 * Admin can approve or reject.
 */
import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

interface KycEntry {
  id:         string;
  userId:     string;
  name:       string;
  role:       string;
  phone:      string;
  submitted:  string;
  docType:    string;
  status:     "pending" | "approved" | "rejected";
}

const INITIAL: KycEntry[] = [
  { id:"KYC-001", userId:"USR-005", name:"Eva Kanyange",       role:"agent",        phone:"+250788100005", submitted:"2026-04-22 08:30", docType:"National ID",  status:"pending"  },
  { id:"KYC-002", userId:"USR-008", name:"Henry Bizimana",     role:"master_agent", phone:"+250788100008", submitted:"2026-04-21 14:10", docType:"Passport",     status:"pending"  },
  { id:"KYC-003", userId:"USR-009", name:"Isabelle Murekatete",role:"agent",        phone:"+250788100009", submitted:"2026-04-20 11:00", docType:"National ID",  status:"pending"  },
  { id:"KYC-004", userId:"USR-010", name:"James Hakizimana",   role:"sub_agent",    phone:"+250788100010", submitted:"2026-04-19 09:45", docType:"National ID",  status:"approved" },
  { id:"KYC-005", userId:"USR-011", name:"Josephine Uwineza",  role:"agent",        phone:"+250788100011", submitted:"2026-04-18 16:00", docType:"Driving Lic.", status:"rejected" },
];

const STATUS_BADGE: Record<string, string> = {
  pending:  "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400",
  approved: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400",
  rejected: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
};

const AdminKyc: FC = () => {
  const [entries, setEntries] = useState<KycEntry[]>(INITIAL);
  const [filter,  setFilter]  = useState<"all" | "pending" | "approved" | "rejected">("pending");

  const update = (id: string, status: "approved" | "rejected") =>
    setEntries(prev => prev.map(e => e.id === id ? { ...e, status } : e));

  const pending  = entries.filter(e => e.status === "pending").length;
  const visible  = entries.filter(e => filter === "all" || e.status === filter);

  return (
    <Fragment>
      <Pageheader currentpage="KYC Approval" activepage="User Management" mainpage="KYC Approval" />

      <div className="p-4 md:p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">KYC Queue</h2>
            {pending > 0 && (
              <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-0.5">
                {pending} submission{pending > 1 ? "s" : ""} awaiting review
              </p>
            )}
          </div>
          <div className="flex gap-1 bg-gray-100 dark:bg-zinc-800 rounded-xl p-1">
            {(["pending","approved","rejected","all"] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                  filter === f ? "bg-white dark:bg-zinc-700 text-blue-600 shadow-sm" : "text-gray-500 dark:text-zinc-400 hover:text-gray-700"
                }`}
              >{f}</button>
            ))}
          </div>
        </div>

        {/* Cards */}
        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-gray-400">
              <i className="bx bx-id-card text-5xl mb-3"></i>
              <p className="text-sm">No submissions in this category</p>
            </div>
          ) : visible.map(e => (
            <div key={e.id} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                {/* Info */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <i className="bx bx-id-card text-blue-600 dark:text-blue-400 text-xl"></i>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{e.name}</p>
                    <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
                      {e.userId} · {e.role.replace("_"," ")} · {e.phone}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
                      Document: <span className="font-medium">{e.docType}</span> · Submitted {e.submitted}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_BADGE[e.status]}`}>
                    {e.status}
                  </span>
                  {e.status === "pending" && (
                    <>
                      <button
                        onClick={() => update(e.id, "approved")}
                        className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition"
                      >Approve</button>
                      <button
                        onClick={() => update(e.id, "rejected")}
                        className="px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold rounded-lg transition dark:bg-red-500/20 dark:text-red-400 dark:hover:bg-red-500/30"
                      >Reject</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Fragment>
  );
};

export default AdminKyc;
