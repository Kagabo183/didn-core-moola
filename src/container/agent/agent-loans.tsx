import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";

const fmt = (n: number) => `RWF ${n.toLocaleString()}`;

type LoanStatus = "active" | "pending" | "paid" | "rejected";
type Step = "form" | "confirm" | "submitted";

interface Loan {
  id:         string;
  amount:     number;
  repayment:  number;
  fee:        number;
  status:     LoanStatus;
  disbursed:  string;
  due:        string;
  remaining:  number;
}

const DEMO_LOANS: Loan[] = [
  { id: "LN-0041", amount: 50000, repayment: 52500, fee: 2500, status: "active",   disbursed: "Apr 18, 2026", due: "May 18, 2026", remaining: 52500 },
  { id: "LN-0028", amount: 30000, repayment: 31500, fee: 1500, status: "paid",     disbursed: "Mar 10, 2026", due: "Apr 10, 2026", remaining: 0     },
  { id: "LN-0017", amount: 20000, repayment: 21000, fee: 1000, status: "paid",     disbursed: "Feb 05, 2026", due: "Mar 05, 2026", remaining: 0     },
];

const STATUS_STYLE: Record<LoanStatus, { label: string; cls: string; dot: string }> = {
  active:   { label: "Active",    cls: "bg-blue-100 text-blue-700",   dot: "bg-blue-500"   },
  pending:  { label: "Reviewing", cls: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-400" },
  paid:     { label: "Paid",      cls: "bg-green-100 text-green-700", dot: "bg-green-500"  },
  rejected: { label: "Rejected",  cls: "bg-red-100 text-red-600",     dot: "bg-red-500"    },
};

const QUICK_AMOUNTS = [10000, 20000, 50000, 100000, 200000];

const FLOAT_BALANCE  = 22000;
const MAX_ELIGIBLE   = 150000;
const FEE_RATE       = 0.05;

const AgentLoans: FC = () => {
  const [step,       setStep]    = useState<Step>("form");
  const [amount,     setAmount]  = useState("");
  const [purpose,    setPurpose] = useState("");
  const [loans,      setLoans]   = useState<Loan[]>(DEMO_LOANS);
  const [activeTab,  setTab]     = useState<"borrow" | "history">("borrow");

  const parsed      = parseFloat(amount) || 0;
  const fee         = Math.round(parsed * FEE_RATE);
  const repayment   = parsed + fee;
  const canSubmit   = parsed >= 5000 && parsed <= MAX_ELIGIBLE && purpose.trim().length > 0;
  const activeLoans = loans.filter(l => l.status === "active" || l.status === "pending");
  const hasActive   = activeLoans.length > 0;

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); setStep("confirm"); };

  const handleConfirm = () => {
    const newLoan: Loan = {
      id:        `LN-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      amount:    parsed,
      repayment,
      fee,
      status:    "pending",
      disbursed: "Pending",
      due:       "—",
      remaining: repayment,
    };
    setLoans(prev => [newLoan, ...prev]);
    setStep("submitted");
  };

  const resetForm = () => {
    setAmount("");
    setPurpose("");
    setStep("form");
    setTab("borrow");
  };

  return (
    <Fragment>
      <Pageheader currentpage="Borrow Float" activepage="My Workspace" mainpage="Borrow Float" />

      <div className="space-y-5">

        {/* ── Eligibility banner ── */}
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-[18px] p-6 text-white flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center flex-shrink-0">
            <i className="bx bx-money-withdraw text-3xl text-white"></i>
          </div>
          <div className="flex-1">
            <p className="text-sm text-white/70 font-medium">Your Borrowing Limit</p>
            <p className="text-3xl font-extrabold mt-0.5">{fmt(MAX_ELIGIBLE)}</p>
            <p className="text-xs text-white/60 mt-1">Based on your transaction history and current float activity</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs text-white/60">Float Balance</p>
            <p className="text-lg font-bold">{fmt(FLOAT_BALANCE)}</p>
          </div>
        </div>

        {/* ── Active loan warning ── */}
        {hasActive && (
          <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-2xl px-5 py-4">
            <i className="bx bx-info-circle text-blue-600 text-xl flex-shrink-0 mt-0.5"></i>
            <div>
              <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">You have an active advance</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                You currently owe <strong>{fmt(activeLoans[0].remaining)}</strong> on {activeLoans[0].id}.
                You can request another advance once this is repaid.
              </p>
            </div>
          </div>
        )}

        {/* ── Tabs ── */}
        <div className="flex gap-2">
          {(["borrow", "history"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${
                activeTab === t
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50"
              }`}
            >
              {t === "borrow" ? "Request Advance" : "Advance History"}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════
            REQUEST ADVANCE TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "borrow" && (
          <>
            {/* Step: Form */}
            {step === "form" && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

                {/* Form */}
                <div className="lg:col-span-3 bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
                  <h2 className="text-base font-bold text-gray-800 dark:text-white mb-1">Request a Float Advance</h2>
                  <p className="text-sm text-gray-400 dark:text-zinc-400 mb-5">
                    Get float credited to your account instantly. A 5% service fee applies.
                  </p>

                  <form onSubmit={handleSubmit} className="space-y-5">

                    {/* Amount */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">
                        How much do you need? (RWF)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">RWF</span>
                        <input
                          type="number"
                          value={amount}
                          onChange={e => setAmount(e.target.value)}
                          placeholder="0"
                          min="5000"
                          max={MAX_ELIGIBLE}
                          className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-xl pl-14 pr-4 py-3 text-lg font-bold focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                          required
                        />
                      </div>
                      {parsed > 0 && parsed < 5000 && (
                        <p className="mt-1 text-xs text-red-500">Minimum advance is RWF 5,000</p>
                      )}
                      {parsed > MAX_ELIGIBLE && (
                        <p className="mt-1 text-xs text-red-500">Maximum advance is {fmt(MAX_ELIGIBLE)}</p>
                      )}
                      <div className="flex flex-wrap gap-2 mt-2">
                        {QUICK_AMOUNTS.map(a => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setAmount(String(a))}
                            className={`px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                              parsed === a ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            {fmt(a)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Purpose */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">
                        Why do you need this advance?
                      </label>
                      <textarea
                        value={purpose}
                        onChange={e => setPurpose(e.target.value)}
                        placeholder="e.g. Float ran out during peak hours and customers are waiting"
                        rows={3}
                        className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-xl px-4 py-2.5 text-sm resize-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!canSubmit || hasActive}
                      className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl py-3 font-semibold text-sm hover:opacity-90 transition shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <i className="bx bx-check-circle text-lg"></i>
                      Review Request
                    </button>
                    {hasActive && (
                      <p className="text-center text-xs text-gray-400">Repay your current advance to request a new one.</p>
                    )}
                  </form>
                </div>

                {/* How it works */}
                <div className="lg:col-span-2 space-y-4">
                  {parsed >= 5000 && (
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-[14px] p-5">
                      <p className="text-sm font-bold text-indigo-800 dark:text-indigo-300 mb-3">Advance Summary</p>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Advance amount</span>
                          <span className="font-semibold text-gray-800 dark:text-white">{fmt(parsed)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Service fee (5%)</span>
                          <span className="font-semibold text-orange-600">{fmt(fee)}</span>
                        </div>
                        <div className="border-t border-indigo-200 dark:border-indigo-700 pt-2 mt-1 flex justify-between">
                          <span className="text-gray-500 font-semibold">Total to repay</span>
                          <span className="font-extrabold text-indigo-700 dark:text-indigo-300 text-base">{fmt(repayment)}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 p-5">
                    <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">How it works</p>
                    <div className="space-y-3">
                      {[
                        { icon: "bx bx-edit",       label: "Submit your request", sub: "Tell us how much you need and why"  },
                        { icon: "bx bx-time-five",   label: "Quick review",        sub: "Reviewed within minutes"            },
                        { icon: "bx bx-wallet-alt",  label: "Float credited",      sub: "Added to your balance instantly"   },
                        { icon: "bx bx-refresh",     label: "Auto-repayment",      sub: "Deducted from your earnings"       },
                      ].map((s, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                            <i className={`${s.icon} text-indigo-600 text-sm`}></i>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-gray-700 dark:text-zinc-300">{s.label}</p>
                            <p className="text-xs text-gray-400 dark:text-zinc-500">{s.sub}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step: Confirm */}
            {step === "confirm" && (
              <div className="max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
                <h2 className="text-base font-bold text-gray-800 dark:text-white mb-1">Confirm Your Request</h2>
                <p className="text-sm text-gray-400 mb-5">Please review before submitting.</p>

                <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl p-4 space-y-2 text-sm mb-5">
                  <div className="flex justify-between">
                    <span className="text-gray-500">You receive</span>
                    <span className="font-bold text-gray-900 dark:text-white text-base">{fmt(parsed)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Service fee</span>
                    <span className="font-semibold text-orange-600">{fmt(fee)}</span>
                  </div>
                  <div className="border-t border-indigo-200 dark:border-indigo-700 pt-2 flex justify-between">
                    <span className="text-gray-500">Total repayment</span>
                    <span className="font-extrabold text-indigo-700 dark:text-indigo-300">{fmt(repayment)}</span>
                  </div>
                  <div className="border-t border-indigo-200 dark:border-indigo-700 pt-2 flex justify-between">
                    <span className="text-gray-500">Reason</span>
                    <span className="font-medium text-gray-700 dark:text-zinc-300 text-right max-w-[180px]">{purpose}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-5">
                  By confirming, you agree that the repayment of {fmt(repayment)} will be automatically deducted from your float earnings.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setStep("form")}
                    className="flex-1 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                  >
                    Go Back
                  </button>
                  <button
                    onClick={handleConfirm}
                    className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:opacity-90 transition shadow-md"
                  >
                    Confirm Request
                  </button>
                </div>
              </div>
            )}

            {/* Step: Submitted */}
            {step === "submitted" && (
              <div className="max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-8 text-center">
                <div className="w-20 h-20 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mx-auto mb-5">
                  <i className="bx bx-check-circle text-5xl text-indigo-600"></i>
                </div>
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">Request Submitted!</h2>
                <p className="text-sm text-gray-400 dark:text-zinc-500 mt-2 mb-6">
                  Your float advance request is under review. You'll be notified once it's approved. Most requests are processed within minutes.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={resetForm}
                    className="flex-1 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                  >
                    New Request
                  </button>
                  <button
                    onClick={() => { setStep("form"); setTab("history"); }}
                    className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:opacity-90 transition"
                  >
                    View History
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ══════════════════════════════════════════════
            HISTORY TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "history" && (
          <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-700">
              <h2 className="text-sm font-bold text-gray-800 dark:text-white">Advance History</h2>
            </div>
            {loans.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-gray-400 dark:text-zinc-500">
                <i className="bx bx-money text-5xl mb-3"></i>
                <p className="text-sm">No advance history yet</p>
              </div>
            ) : (
              <div className="space-y-0 divide-y divide-gray-50 dark:divide-zinc-800">
                {loans.map(loan => {
                  const s = STATUS_STYLE[loan.status];
                  return (
                    <div key={loan.id} className="px-5 py-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                        <i className="bx bx-money-withdraw text-indigo-600 text-lg"></i>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-gray-800 dark:text-white">{fmt(loan.amount)}</p>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${s.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}></span>
                            {s.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
                          {loan.id} · Disbursed {loan.disbursed}
                          {loan.due !== "—" && ` · Due ${loan.due}`}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-gray-400 dark:text-zinc-500">Repayment</p>
                        <p className={`text-sm font-bold ${loan.status === "paid" ? "text-emerald-600" : "text-gray-800 dark:text-white"}`}>
                          {loan.status === "paid" ? "Paid" : fmt(loan.remaining)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default AgentLoans;
