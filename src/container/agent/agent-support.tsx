import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

type IssueStatus = "open" | "in_progress" | "resolved";
type IssueType   =
  | "float_problem"
  | "transaction_error"
  | "account_locked"
  | "commission_missing"
  | "technical_issue"
  | "other";

interface Issue {
  id:          string;
  type:        IssueType;
  description: string;
  status:      IssueStatus;
  createdAt:   string;
  updatedAt:   string;
  note?:       string;
}

const DEMO_ISSUES: Issue[] = [
  {
    id:          "SR-0041",
    type:        "transaction_error",
    description: "Customer phone number +250 788 123 456 did not receive money after cash-out. Transaction shows completed but customer says nothing arrived.",
    status:      "in_progress",
    createdAt:   "Apr 22, 2026 · 10:15 AM",
    updatedAt:   "Apr 22, 2026 · 11:30 AM",
    note:        "Our team is investigating with the network provider. We'll update you within 2 hours.",
  },
  {
    id:          "SR-0028",
    type:        "float_problem",
    description: "Bought float of RWF 50,000 via MoMo but it was not credited to my account after 30 minutes.",
    status:      "resolved",
    createdAt:   "Apr 18, 2026 · 08:45 AM",
    updatedAt:   "Apr 18, 2026 · 09:10 AM",
    note:        "Float has been manually credited. We apologize for the delay.",
  },
  {
    id:          "SR-0019",
    type:        "commission_missing",
    description: "Commission for the week of Apr 7–13 was not reflected in my earnings.",
    status:      "resolved",
    createdAt:   "Apr 14, 2026 · 02:00 PM",
    updatedAt:   "Apr 15, 2026 · 09:00 AM",
    note:        "Commission recalculated and credited. Check your Earnings page.",
  },
];

const ISSUE_TYPES: { value: IssueType; label: string; icon: string }[] = [
  { value: "float_problem",     label: "Float Problem",        icon: "bx bx-wallet-alt"    },
  { value: "transaction_error", label: "Transaction Error",    icon: "bx bx-transfer-alt"  },
  { value: "account_locked",    label: "Account Locked",       icon: "bx bx-lock-alt"      },
  { value: "commission_missing",label: "Missing Commission",   icon: "bx bx-money"         },
  { value: "technical_issue",   label: "Technical Problem",    icon: "bx bx-bug"           },
  { value: "other",             label: "Other",                icon: "bx bx-help-circle"   },
];

const STATUS_STYLE: Record<IssueStatus, { label: string; cls: string; dot: string; icon: string }> = {
  open:        { label: "Open",        cls: "bg-red-100 text-red-700",    dot: "bg-red-500",    icon: "bx bx-circle"      },
  in_progress: { label: "In Progress", cls: "bg-blue-100 text-blue-700",  dot: "bg-blue-500",   icon: "bx bx-loader-alt"  },
  resolved:    { label: "Resolved",    cls: "bg-green-100 text-green-700",dot: "bg-green-500",  icon: "bx bx-check-circle"},
};

type Tab = "new" | "my-requests";

const AgentSupport: FC = () => {
  const [activeTab,  setTab]       = useState<Tab>("my-requests");
  const [issues,     setIssues]    = useState<Issue[]>(DEMO_ISSUES);
  const [issueType,  setIssueType] = useState<IssueType | "">("");
  const [desc,       setDesc]      = useState("");
  const [submitted,  setSubmitted] = useState(false);
  const [filter,     setFilter]    = useState<"all" | IssueStatus>("all");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newIssue: Issue = {
      id:          `SR-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      type:        issueType as IssueType,
      description: desc,
      status:      "open",
      createdAt:   "Just now",
      updatedAt:   "Just now",
    };
    setIssues(prev => [newIssue, ...prev]);
    setSubmitted(true);
  };

  const resetForm = () => {
    setIssueType("");
    setDesc("");
    setSubmitted(false);
    setTab("my-requests");
  };

  const filtered = filter === "all" ? issues : issues.filter(i => i.status === filter);

  return (
    <Fragment>
      <Pageheader currentpage="Support" activepage="My Workspace" mainpage="Support" />

      <div className="space-y-5">

        {/* ── Stats banner ── */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Open",        value: issues.filter(i => i.status === "open").length,        bg: "bg-red-50 dark:bg-red-900/20",   ic: "text-red-500",   border: "border-red-100 dark:border-red-800",   icon: "bx bx-error-circle"    },
            { label: "In Progress", value: issues.filter(i => i.status === "in_progress").length, bg: "bg-blue-50 dark:bg-blue-900/20", ic: "text-blue-600",  border: "border-blue-100 dark:border-blue-800", icon: "bx bx-time-five"       },
            { label: "Resolved",    value: issues.filter(i => i.status === "resolved").length,    bg: "bg-green-50 dark:bg-green-900/20",ic: "text-green-600",border: "border-green-100 dark:border-green-800",icon: "bx bx-check-circle"    },
          ].map(s => (
            <div key={s.label} className={`${s.bg} border ${s.border} rounded-[14px] p-4 flex items-center gap-4`}>
              <div className={`w-9 h-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center flex-shrink-0 ${s.ic}`}>
                <i className={`${s.icon} text-lg`}></i>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-gray-900 dark:text-white leading-tight">{s.value}</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-2">
          {([
            { key: "my-requests", label: "My Requests" },
            { key: "new",         label: "New Request"  },
          ] as { key: Tab; label: string }[]).map(t => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setSubmitted(false); }}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${
                activeTab === t.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════
            NEW REQUEST TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "new" && (
          <>
            {!submitted ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Form */}
                <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
                  <h2 className="text-base font-bold text-gray-800 dark:text-white mb-1">Report an Issue</h2>
                  <p className="text-sm text-gray-400 dark:text-zinc-400 mb-5">Our support team responds within 2 hours.</p>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Issue type */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-2">What type of issue?</label>
                      <div className="grid grid-cols-2 gap-2">
                        {ISSUE_TYPES.map(it => (
                          <button
                            key={it.value}
                            type="button"
                            onClick={() => setIssueType(it.value)}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition text-sm ${
                              issueType === it.value
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                                : "border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:border-gray-300 dark:hover:border-zinc-600"
                            }`}
                          >
                            <i className={`${it.icon} text-lg flex-shrink-0 ${issueType === it.value ? "text-blue-600" : "text-gray-400"}`}></i>
                            <span className="font-medium leading-tight">{it.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Describe your issue</label>
                      <textarea
                        value={desc}
                        onChange={e => setDesc(e.target.value)}
                        placeholder="Provide as much detail as possible. Include phone numbers, transaction references, amounts, and times if relevant."
                        rows={4}
                        className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-xl px-4 py-2.5 text-sm resize-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                        required
                      />
                      <p className="text-xs text-gray-400 mt-1">{desc.length}/500 characters</p>
                    </div>

                    <button
                      type="submit"
                      disabled={!issueType || desc.trim().length < 10}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold text-sm transition shadow-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <i className="bx bx-send text-lg"></i>
                      Submit Request
                    </button>
                  </form>
                </div>

                {/* Tips */}
                <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
                  <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">Tips for faster resolution</p>
                  <div className="space-y-3">
                    {[
                      "Include transaction reference numbers (e.g. TXN-XXXXX)",
                      "Add customer phone numbers involved",
                      "Mention the exact time and date of the issue",
                      "Describe what you expected to happen vs what actually happened",
                    ].map((tip, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-[10px] font-bold text-blue-600">{i + 1}</span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-zinc-400">{tip}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-3">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Response times</p>
                    <div className="mt-2 space-y-1 text-xs text-gray-500 dark:text-zinc-400">
                      <div className="flex justify-between"><span>Urgent issues</span><span className="font-medium text-blue-600">Under 1 hour</span></div>
                      <div className="flex justify-between"><span>Standard issues</span><span className="font-medium text-blue-600">2–4 hours</span></div>
                      <div className="flex justify-between"><span>General enquiries</span><span className="font-medium text-blue-600">1 business day</span></div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-8 text-center">
                <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-5">
                  <i className="bx bx-check-circle text-5xl text-green-500"></i>
                </div>
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">Request Submitted</h2>
                <p className="text-sm text-gray-400 dark:text-zinc-500 mt-2 mb-6">
                  Our support team will review your issue and get back to you within 2 hours.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => { setSubmitted(false); }}
                    className="flex-1 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                  >
                    New Request
                  </button>
                  <button
                    onClick={resetForm}
                    className="flex-1 bg-blue-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-700 transition"
                  >
                    View My Requests
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ══════════════════════════════════════════════
            MY REQUESTS TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "my-requests" && (
          <>
            {/* Status filter */}
            <div className="flex flex-wrap gap-2">
              {([
                { key: "all",        label: "All"         },
                { key: "open",       label: "Open"        },
                { key: "in_progress",label: "In Progress" },
                { key: "resolved",   label: "Resolved"    },
              ] as { key: "all" | IssueStatus; label: string }[]).map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-4 py-1.5 rounded-xl text-sm font-medium transition ${
                    filter === f.key
                      ? "bg-gray-800 dark:bg-white text-white dark:text-gray-900 shadow-sm"
                      : "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-gray-400 dark:text-zinc-500 bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700">
                <i className="bx bx-support text-5xl mb-3"></i>
                <p className="text-sm font-medium">No requests found</p>
                <button
                  onClick={() => setTab("new")}
                  className="mt-4 px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
                >
                  Submit a Request
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map(issue => {
                  const s  = STATUS_STYLE[issue.status];
                  const it = ISSUE_TYPES.find(t => t.value === issue.type);
                  return (
                    <div key={issue.id} className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                            <i className={`${it?.icon ?? "bx bx-help-circle"} text-blue-600 text-base`}></i>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800 dark:text-white">{it?.label ?? issue.type}</p>
                            <p className="text-xs text-gray-400 dark:text-zinc-500 font-mono mt-0.5">{issue.id} · {issue.createdAt}</p>
                          </div>
                        </div>
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 flex-shrink-0 ${s.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}></span>
                          {s.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-zinc-300 leading-relaxed">{issue.description}</p>
                      {issue.note && (
                        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl px-4 py-3 flex items-start gap-2">
                          <i className="bx bx-message-dots text-blue-600 text-base flex-shrink-0 mt-0.5"></i>
                          <div>
                            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-0.5">Support Team</p>
                            <p className="text-xs text-blue-700 dark:text-blue-300">{issue.note}</p>
                          </div>
                        </div>
                      )}
                      <p className="text-[10px] text-gray-400 dark:text-zinc-600 mt-2">Last updated: {issue.updatedAt}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

      </div>
    </Fragment>
  );
};

export default AgentSupport;
