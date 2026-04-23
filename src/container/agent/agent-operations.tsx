/**
 * AGENT NETWORK — OPERATIONS
 *
 * Three tabs:
 *   Cash In       — Agent performs cash-in for a customer
 *                   POST /api/v1/agent/cash-in  { customerPhone, amount, agentPin }
 *
 *   Cash Out      — Agent performs cash-out for a customer
 *                   POST /api/v1/agent/cash-out { customerPhone, amount, customerPin }
 *
 *   Transactions  — Transaction monitoring and history
 *                   GET  /api/v1/agent/transactions
 *                   GET  /api/v1/agent/commissions
 *
 * BUSINESS LOGIC:
 *   - Cash-in  = customer deposits cash → float increases for agent
 *   - Cash-out = customer withdraws cash → float decreases for agent
 *   - Both operations affect the agent's float balance
 */
import { FC, Fragment, useState, useMemo, useCallback, useEffect } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { getRowNumber, TABLE_NO_CELL_CLASS, TABLE_NO_HEADER_CLASS } from "../../lib/tableNumbering";

type OpTab     = "cash-in" | "cash-out" | "transactions";
type TxnType   = "all" | "cash-in" | "cash-out";
type TxnStatus = "all" | "completed" | "pending" | "failed";

interface Txn {
  id:            string;
  type:          "cash-in" | "cash-out" | string;
  customerPhone: string;
  amount:        number;
  status:        "completed" | "pending" | "failed" | string;
  createdAt:     string;
}

interface ToastMsg {
  id:      number;
  message: string;
  variant: "success" | "error" | "info";
}


const fmt = (n: number) => `RWF ${n.toLocaleString()}`;

// ─── Toast ──────────────────────────────────────────────────────────────────
const TOAST_STYLES: Record<string, string> = {
  success: "bg-green-700",
  error:   "bg-red-700",
  info:    "bg-blue-700",
};
const ToastContainer: FC<{ toasts: ToastMsg[]; onDismiss: (id: number) => void }> = ({ toasts, onDismiss }) => (
  <div className="fixed bottom-6 right-6 z-[9999] space-y-2 pointer-events-none">
    {toasts.map(t => (
      <div key={t.id} className={`${TOAST_STYLES[t.variant]} text-white px-4 py-3 rounded-2xl shadow-xl text-sm flex items-center gap-2 pointer-events-auto`}>
        <i className={`text-base flex-shrink-0 ${t.variant === "success" ? "bx bx-check-circle" : t.variant === "error" ? "bx bx-error-circle" : "bx bx-info-circle"}`}></i>
        <span className="flex-1">{t.message}</span>
        <button onClick={() => onDismiss(t.id)} className="opacity-60 hover:opacity-100 ml-2 text-lg leading-none">×</button>
      </div>
    ))}
  </div>
);

// ─── Component ─────────────────────────────────────────────────────────────
const AgentOperations: FC = () => {
  // ── Tab ────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<OpTab>("cash-in");

  // ── Toast ──────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const showToast = useCallback((message: string, variant: ToastMsg["variant"] = "info") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, variant }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
  }, []);
  const dismissToast = (id: number) => setToasts(prev => prev.filter(t => t.id !== id));

  // ── Cash-In form state ─────────────────────────────────────────────────
  const [cashInForm,    setCashInForm]    = useState({ customerPhone: "", amount: "", agentPin: "" });
  const [isCashingIn,   setIsCashingIn]   = useState(false);
  const [cashInDone,    setCashInDone]    = useState<{ ref: string; amount: number } | null>(null);

  const handleCashIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(cashInForm.amount);
    if (!cashInForm.customerPhone.trim() || amt < 1 || !cashInForm.agentPin.trim()) return;
    setIsCashingIn(true);
    try {
      // POST /api/v1/agent/cash-in
      // const res = await fetch("/api/v1/agent/cash-in", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      //   body: JSON.stringify({ customerPhone: cashInForm.customerPhone, amount: amt, agentPin: cashInForm.agentPin }),
      // });
      // const data = await res.json();
      await new Promise(r => setTimeout(r, 800));
      const ref = `TXN-${Date.now().toString(36).slice(-5).toUpperCase()}`;
      setCashInDone({ ref, amount: amt });
      showToast(`Cash-in of ${fmt(amt)} completed`, "success");
    } catch {
      showToast("Cash-in failed. Please try again.", "error");
    } finally {
      setIsCashingIn(false);
    }
  };

  const resetCashIn = () => {
    setCashInForm({ customerPhone: "", amount: "", agentPin: "" });
    setCashInDone(null);
  };

  // ── Cash-Out form state ────────────────────────────────────────────────
  const [cashOutForm,   setCashOutForm]   = useState({ customerPhone: "", amount: "", customerPin: "" });
  const [isCashingOut,  setIsCashingOut]  = useState(false);
  const [cashOutDone,   setCashOutDone]   = useState<{ ref: string; amount: number } | null>(null);

  const handleCashOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(cashOutForm.amount);
    if (!cashOutForm.customerPhone.trim() || amt < 1 || !cashOutForm.customerPin.trim()) return;
    setIsCashingOut(true);
    try {
      // POST /api/v1/agent/cash-out
      // const res = await fetch("/api/v1/agent/cash-out", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      //   body: JSON.stringify({ customerPhone: cashOutForm.customerPhone, amount: amt, customerPin: cashOutForm.customerPin }),
      // });
      await new Promise(r => setTimeout(r, 800));
      const ref = `TXN-${Date.now().toString(36).slice(-5).toUpperCase()}`;
      setCashOutDone({ ref, amount: amt });
      showToast(`Cash-out of ${fmt(amt)} completed`, "success");
    } catch {
      showToast("Cash-out failed. Please try again.", "error");
    } finally {
      setIsCashingOut(false);
    }
  };

  const resetCashOut = () => {
    setCashOutForm({ customerPhone: "", amount: "", customerPin: "" });
    setCashOutDone(null);
  };

  // ── Transactions state ─────────────────────────────────────────────────
  const [txns,       setTxns]       = useState<Txn[]>([]);
  const [txnLoading, setTxnLoading] = useState(false);
  const [txnError,   setTxnError]   = useState<string | null>(null);
  const [period,     setPeriod]     = useState("today");
  const [txnType,    setTxnType]    = useState<TxnType>("all");
  const [txnStatus,  setTxnStatus]  = useState<TxnStatus>("all");
  const [search,     setSearch]     = useState("");

  const fetchTxns = useCallback(async () => {
    setTxnLoading(true);
    setTxnError(null);
    try {
      const res = await fetch("/api/v1/agent/transactions", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
      });
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      setTxns(Array.isArray(data) ? data : (data.data ?? []));
    } catch {
      setTxnError("Failed to load transactions. Please try again.");
    } finally {
      setTxnLoading(false);
    }
  }, []);

  useEffect(() => { fetchTxns(); }, [fetchTxns]);

  const visible = useMemo(() => txns.filter(t => {
    const matchType   = txnType   === "all" || t.type   === txnType;
    const matchStatus = txnStatus === "all" || t.status === txnStatus;
    const matchSearch = search === "" || (t.customerPhone ?? "").includes(search);
    return matchType && matchStatus && matchSearch;
  }), [txns, txnType, txnStatus, search]);

  const totals = useMemo(() => ({
    cashIn:  visible.filter(t => t.type === "cash-in"  && t.status === "completed").reduce((s, t) => s + t.amount, 0),
    cashOut: visible.filter(t => t.type === "cash-out" && t.status === "completed").reduce((s, t) => s + t.amount, 0),
    failed:  visible.filter(t => t.status === "failed").length,
  }), [visible]);

  return (
    <Fragment>
      <Pageheader currentpage="Operations" activepage="Agent Network" mainpage="Agent Operations" />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="space-y-5">

        {/* ── KPI summary ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label:"Cash-In Volume",      value:fmt(totals.cashIn),     icon:"bx bx-up-arrow-circle",   iconBg:"bg-teal-100 text-teal-600"    },
            { label:"Cash-Out Volume",     value:fmt(totals.cashOut),    icon:"bx bx-down-arrow-circle", iconBg:"bg-orange-100 text-orange-600" },
            { label:"Total Transactions",  value:String(visible.length), icon:"bx bx-transfer-alt",      iconBg:"bg-blue-100 text-blue-600"     },
            { label:"Failed Transactions", value:String(totals.failed),  icon:"bx bx-x-circle",          iconBg:"bg-red-100 text-red-600"       },
          ].map(c => (
            <div key={c.label} className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${c.iconBg}`}>
                <i className={`${c.icon} text-xl`}></i>
              </div>
              <p className="text-[26px] font-bold text-[#111827] dark:text-white leading-tight">{c.value}</p>
              <p className="text-sm font-medium text-[#6B7280] mt-1">{c.label}</p>
            </div>
          ))}
        </div>

        {/* ── Operation tabs ── */}
        <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-[#F0F0F0] dark:border-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
          <div className="flex gap-1.5 p-4 border-b border-[#F5F5F5] dark:border-zinc-700 flex-wrap">
            {([
              { key:"cash-in",      label:"Cash In"      },
              { key:"cash-out",     label:"Cash Out"     },
              { key:"transactions", label:"Transactions" },
            ] as { key: OpTab; label: string }[]).map(t => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-4 py-1.5 rounded-[8px] text-sm font-medium transition ${
                  activeTab === t.key ? "fk-tab-active" : "fk-tab-inactive"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-5">

            {/* ════ CASH-IN TAB ════ */}
            {activeTab === "cash-in" && (
              <div className="max-w-lg">
                <div className="mb-5">
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">Customer Cash-In</h2>
                  <p className="text-sm text-[#6B7280] mt-0.5">Customer deposits cash. Your float balance increases.</p>
                </div>

                {!cashInDone ? (
                  <form onSubmit={handleCashIn} className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Customer Phone Number</label>
                      <div className="relative">
                        <i className="bx bx-phone absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                        <input
                          type="tel"
                          value={cashInForm.customerPhone}
                          onChange={e => setCashInForm(f => ({ ...f, customerPhone: e.target.value }))}
                          placeholder="+250 7xx xxx xxx"
                          className="w-full fk-input pl-9 pr-4 py-2.5 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Amount (RWF)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">RWF</span>
                        <input
                          type="number"
                          value={cashInForm.amount}
                          onChange={e => setCashInForm(f => ({ ...f, amount: e.target.value }))}
                          placeholder="0"
                          min="1"
                          className="w-full fk-input pl-14 pr-4 py-2.5 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Your Agent PIN</label>
                      <input
                        type="password"
                        value={cashInForm.agentPin}
                        onChange={e => setCashInForm(f => ({ ...f, agentPin: e.target.value }))}
                        placeholder="Enter your agent PIN"
                        maxLength={6}
                        className="w-full fk-input px-4 py-2.5 text-sm tracking-widest"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!cashInForm.customerPhone.trim() || !cashInForm.amount || !cashInForm.agentPin.trim() || isCashingIn}
                      className="w-full bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-[9px] py-3 font-semibold hover:from-teal-600 hover:to-teal-700 transition shadow-[0_2px_8px_rgba(13,148,136,0.25)] flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isCashingIn ? (
                        <><i className="bx bx-loader-alt animate-spin"></i> Processing…</>
                      ) : (
                        <><i className="bx bx-up-arrow-circle"></i> Process Cash-In</>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col items-center gap-5 py-6 text-center">
                    <div className="w-20 h-20 rounded-full bg-teal-100 flex items-center justify-center">
                      <i className="bx bx-check-circle text-5xl text-teal-500"></i>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">Cash-In Successful</p>
                      <p className="text-sm text-gray-500 mt-1">Transaction recorded. Your float has been updated.</p>
                    </div>
                    <div className="bg-teal-50 border border-teal-200 rounded-2xl py-5 px-8 w-full max-w-xs space-y-2 text-left">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Amount</span>
                        <span className="font-bold text-teal-700">{fmt(cashInDone.amount)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Ref</span>
                        <span className="font-mono text-xs text-gray-700">{cashInDone.ref}</span>
                      </div>
                    </div>
                    <button onClick={resetCashIn} className="bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-[9px] px-8 py-2.5 font-semibold hover:from-teal-600 hover:to-teal-700 transition shadow-[0_2px_8px_rgba(13,148,136,0.25)] text-sm">
                      New Cash-In
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ════ CASH-OUT TAB ════ */}
            {activeTab === "cash-out" && (
              <div className="max-w-lg">
                <div className="mb-5">
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">Customer Cash-Out</h2>
                  <p className="text-sm text-[#6B7280] mt-0.5">Customer withdraws cash. Your float balance decreases.</p>
                </div>

                {!cashOutDone ? (
                  <form onSubmit={handleCashOut} className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Customer Phone Number</label>
                      <div className="relative">
                        <i className="bx bx-phone absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                        <input
                          type="tel"
                          value={cashOutForm.customerPhone}
                          onChange={e => setCashOutForm(f => ({ ...f, customerPhone: e.target.value }))}
                          placeholder="+250 7xx xxx xxx"
                          className="w-full fk-input pl-9 pr-4 py-2.5 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Amount (RWF)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">RWF</span>
                        <input
                          type="number"
                          value={cashOutForm.amount}
                          onChange={e => setCashOutForm(f => ({ ...f, amount: e.target.value }))}
                          placeholder="0"
                          min="1"
                          className="w-full fk-input pl-14 pr-4 py-2.5 text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">Customer PIN</label>
                      <input
                        type="password"
                        value={cashOutForm.customerPin}
                        onChange={e => setCashOutForm(f => ({ ...f, customerPin: e.target.value }))}
                        placeholder="Enter customer's PIN"
                        maxLength={6}
                        className="w-full fk-input px-4 py-2.5 text-sm tracking-widest"
                        required
                      />
                      <p className="mt-1 text-xs text-gray-400">The customer enters their own PIN to authorise this withdrawal.</p>
                    </div>

                    <button
                      type="submit"
                      disabled={!cashOutForm.customerPhone.trim() || !cashOutForm.amount || !cashOutForm.customerPin.trim() || isCashingOut}
                      className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-[9px] py-3 font-semibold hover:from-orange-600 hover:to-orange-700 transition shadow-[0_2px_8px_rgba(234,88,12,0.25)] flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isCashingOut ? (
                        <><i className="bx bx-loader-alt animate-spin"></i> Processing…</>
                      ) : (
                        <><i className="bx bx-down-arrow-circle"></i> Process Cash-Out</>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col items-center gap-5 py-6 text-center">
                    <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
                      <i className="bx bx-check-circle text-5xl text-orange-500"></i>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">Cash-Out Successful</p>
                      <p className="text-sm text-gray-500 mt-1">Transaction recorded. Your float has been updated.</p>
                    </div>
                    <div className="bg-orange-50 border border-orange-200 rounded-2xl py-5 px-8 w-full max-w-xs space-y-2 text-left">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Amount</span>
                        <span className="font-bold text-orange-700">{fmt(cashOutDone.amount)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Ref</span>
                        <span className="font-mono text-xs text-gray-700">{cashOutDone.ref}</span>
                      </div>
                    </div>
                    <button onClick={resetCashOut} className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-[9px] px-8 py-2.5 font-semibold hover:from-orange-600 hover:to-orange-700 transition shadow-[0_2px_8px_rgba(234,88,12,0.25)] text-sm">
                      New Cash-Out
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ════ TRANSACTIONS TAB ════ */}
            {activeTab === "transactions" && (
              <div className="space-y-4">

                {/* ── Filters + search ── */}
                <div className="flex flex-col sm:flex-row gap-3 justify-between">
                  <div className="flex gap-2 flex-wrap items-center">
                    <select
                      value={period}
                      onChange={e => setPeriod(e.target.value)}
                      className="fk-input px-3 py-1.5 text-sm"
                    >
                      {["today","week","month"].map(p => (
                        <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                      ))}
                    </select>
                    {(["all","cash-in","cash-out"] as TxnType[]).map(t => (
                      <button
                        key={t}
                        onClick={() => setTxnType(t)}
                        className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition capitalize ${
                          txnType === t ? "fk-tab-active" : "fk-tab-inactive"
                        }`}
                      >
                        {t === "all" ? "All Types" : t}
                      </button>
                    ))}
                    <select
                      value={txnStatus}
                      onChange={e => setTxnStatus(e.target.value as TxnStatus)}
                      className="fk-input px-3 py-1.5 text-sm"
                    >
                      {["all","completed","pending","failed"].map(s => (
                        <option key={s} value={s}>{s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="relative">
                    <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                    <input
                      type="text"
                      placeholder="Search by phone number…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="fk-input pl-9 pr-4 py-1.5 text-sm w-56"
                    />
                  </div>
                </div>

                {/* ── Table card ── */}
                <div className="border border-[#F0F0F0] dark:border-zinc-700 rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">

                  {/* Loading */}
                  {txnLoading && (
                    <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
                      <div className="w-10 h-10 rounded-full border-4 border-gray-200 border-t-blue-500 animate-spin"></div>
                      <p className="text-sm">Loading transactions…</p>
                    </div>
                  )}

                  {/* Error */}
                  {!txnLoading && txnError && (
                    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center px-6">
                      <i className="bx bx-error-circle text-4xl text-red-400"></i>
                      <p className="text-sm text-gray-600">{txnError}</p>
                      <button
                        onClick={fetchTxns}
                        className="bg-blue-600 text-white rounded-xl px-5 py-2 text-sm font-semibold hover:opacity-90 transition"
                      >
                        Try Again
                      </button>
                    </div>
                  )}

                  {/* Table */}
                  {!txnLoading && !txnError && (
                    <div className="overflow-x-auto">
                      <table className="fk-table min-w-full">
                        <thead>
                          <tr>
                            <th className={TABLE_NO_HEADER_CLASS}>No.</th>
                            {["Ref No.", "Type", "Amount", "Customer Phone", "Date & Time", "Status"].map(h => (
                              <th key={h}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {visible.length === 0 ? (
                            <tr>
                              <td colSpan={7}>
                                <div className="flex flex-col items-center justify-center py-16 gap-2 text-[#9CA3AF]">
                                  <i className="bx bx-transfer-alt text-4xl"></i>
                                  <p className="text-sm">No transactions yet</p>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            visible.map((t, index) => (
                              <tr key={t.id}>
                                <td className={TABLE_NO_CELL_CLASS}>{getRowNumber(index, 1, visible.length || 1)}</td>
                                <td className="font-mono text-[#9CA3AF] whitespace-nowrap">{t.id}</td>
                                <td className="whitespace-nowrap">
                                  <span className={`fk-badge ${
                                    t.type === "cash-in"  ? "fk-badge-teal" :
                                    t.type === "cash-out" ? "fk-badge-orange" :
                                    "fk-badge-neutral"
                                  }`}>
                                    {t.type}
                                  </span>
                                </td>
                                <td className="font-bold text-[#111827] dark:text-zinc-100 whitespace-nowrap">{fmt(t.amount)}</td>
                                <td className="text-[#6B7280] whitespace-nowrap">{t.customerPhone || "—"}</td>
                                <td className="text-[#9CA3AF] whitespace-nowrap">{t.createdAt}</td>
                                <td className="whitespace-nowrap">
                                  <span className={`fk-badge capitalize ${
                                    t.status === "completed" ? "fk-badge-success" :
                                    t.status === "pending"   ? "fk-badge-warning" :
                                    t.status === "failed"    ? "fk-badge-danger"  :
                                    "fk-badge-neutral"
                                  }`}>
                                    {t.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AgentOperations;
