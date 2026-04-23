/**
 * ADMIN — USER MANAGEMENT
 *
 * Lists all users in the system with role, status, and actions.
 * Admin-only page.
 */
import { FC, Fragment, useState, useMemo } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

interface User {
  id:        string;
  name:      string;
  username:  string;
  phone:     string;
  role:      "admin" | "master_agent" | "agent" | "sub_agent";
  status:    "active" | "inactive" | "suspended";
  kyc:       "approved" | "pending" | "rejected";
  createdAt: string;
}

const DEMO_USERS: User[] = [
  { id:"USR-001", name:"Alice Mukamanzi",    username:"alice.admin",     phone:"+250788100001", role:"admin",        status:"active",    kyc:"approved", createdAt:"2025-01-10" },
  { id:"USR-002", name:"Bob Havugimana",     username:"bob.master",      phone:"+250788100002", role:"master_agent", status:"active",    kyc:"approved", createdAt:"2025-03-15" },
  { id:"USR-003", name:"Carol Uwera",        username:"carol.agent",     phone:"+250788100003", role:"agent",        status:"active",    kyc:"approved", createdAt:"2025-06-01" },
  { id:"USR-004", name:"David Nshimiyimana", username:"david.sub",       phone:"+250788100004", role:"sub_agent",    status:"active",    kyc:"approved", createdAt:"2025-08-20" },
  { id:"USR-005", name:"Eva Kanyange",       username:"eva.agent",       phone:"+250788100005", role:"agent",        status:"inactive",  kyc:"pending",  createdAt:"2025-09-12" },
  { id:"USR-006", name:"Frank Gasana",       username:"frank.sub",       phone:"+250788100006", role:"sub_agent",    status:"suspended", kyc:"rejected", createdAt:"2025-10-01" },
  { id:"USR-007", name:"Grace Mukasine",     username:"grace.agent",     phone:"+250788100007", role:"agent",        status:"active",    kyc:"approved", createdAt:"2025-11-05" },
  { id:"USR-008", name:"Henry Bizimana",     username:"henry.master",    phone:"+250788100008", role:"master_agent", status:"active",    kyc:"pending",  createdAt:"2026-01-14" },
];

const ROLE_BADGE: Record<string, string> = {
  admin:        "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  master_agent: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  agent:        "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  sub_agent:    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
};

const STATUS_BADGE: Record<string, string> = {
  active:    "bg-green-100 text-green-700",
  inactive:  "bg-gray-100 text-gray-600",
  suspended: "bg-red-100 text-red-700",
};

const KYC_BADGE: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  pending:  "bg-yellow-100 text-yellow-700",
  rejected: "bg-red-100 text-red-700",
};

const AdminUsers: FC = () => {
  const [search,    setSearch]   = useState("");
  const [roleFlt,   setRoleFlt]  = useState("all");
  const [statusFlt, setStatusFlt]= useState("all");

  const visible = useMemo(() =>
    DEMO_USERS.filter(u =>
      (roleFlt   === "all" || u.role   === roleFlt) &&
      (statusFlt === "all" || u.status === statusFlt) &&
      (!search || u.name.toLowerCase().includes(search.toLowerCase()) ||
       u.username.toLowerCase().includes(search.toLowerCase()) ||
       u.phone.includes(search)),
    ), [search, roleFlt, statusFlt]);

  return (
    <Fragment>
      <Pageheader currentpage="Users" activepage="User Management" mainpage="Users" />

      <div className="p-4 md:p-6 space-y-5">

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label:"Total Users",    value: DEMO_USERS.length,                                      ic:"bx bx-group",        bg:"bg-blue-50 dark:bg-blue-500/10",    color:"text-blue-600"   },
            { label:"Active",         value: DEMO_USERS.filter(u => u.status === "active").length,   ic:"bx bx-check-circle", bg:"bg-green-50 dark:bg-green-500/10",  color:"text-green-600"  },
            { label:"Suspended",      value: DEMO_USERS.filter(u => u.status === "suspended").length,ic:"bx bx-block",        bg:"bg-red-50 dark:bg-red-500/10",      color:"text-red-600"    },
            { label:"KYC Pending",    value: DEMO_USERS.filter(u => u.kyc === "pending").length,     ic:"bx bx-id-card",      bg:"bg-yellow-50 dark:bg-yellow-500/10",color:"text-yellow-600" },
          ].map(k => (
            <div key={k.label} className={`${k.bg} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-9 h-9 rounded-xl bg-white/70 dark:bg-white/10 flex items-center justify-center ${k.color}`}>
                <i className={`${k.ic} text-lg`}></i>
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{k.value}</p>
                <p className="text-xs text-gray-500 dark:text-white/50">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none" placeholder="Search by name, username or phone…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select value={roleFlt}   onChange={e => setRoleFlt(e.target.value)}   className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none">
            <option value="all">All roles</option>
            <option value="admin">Admin</option>
            <option value="master_agent">Master Agent</option>
            <option value="agent">Agent</option>
            <option value="sub_agent">Sub-Agent</option>
          </select>
          <select value={statusFlt} onChange={e => setStatusFlt(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500/30 outline-none">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-100 dark:border-zinc-700">
                  <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                  {["User","Username","Phone","Role","KYC","Status","Joined","Actions"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {visible.map((u, index) => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition">
                    <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 dark:text-white whitespace-nowrap">{u.name}</p>
                      <p className="text-xs text-gray-400 dark:text-zinc-500">{u.id}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 font-mono text-xs">{u.username}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-300 whitespace-nowrap">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${ROLE_BADGE[u.role]}`}>{u.role.replace("_"," ")}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${KYC_BADGE[u.kyc]}`}>{u.kyc}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_BADGE[u.status]}`}>{u.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400 text-xs">{u.createdAt}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button className="text-xs text-blue-600 hover:underline">Edit</button>
                        {u.status !== "suspended" && (
                          <button className="text-xs text-red-500 hover:underline">Suspend</button>
                        )}
                      </div>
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

export default AdminUsers;
