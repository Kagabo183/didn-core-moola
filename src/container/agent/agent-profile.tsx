import { FC, Fragment, useState } from "react";
import Pageheader from "../../components/common/page-header/pageheader";
import { useAuth } from "../../components/common/contextapi";

type KycStatus = "verified" | "pending" | "rejected" | "not_submitted";
type Tab = "profile" | "kyc" | "security";

const ROLE_LABEL: Record<string, string> = {
  sub_agent:    "Agent",
  agent:        "Sector Champion",
  master_agent: "Territory Coordinator",
  admin:        "Administrator",
};

const KYC_STYLE: Record<KycStatus, { label: string; cls: string; icon: string; bg: string; border: string }> = {
  verified:      { label: "Verified",        cls: "bg-green-100 text-green-700",  icon: "bx bxs-badge-check",    bg: "bg-green-50 dark:bg-green-900/20", border: "border-green-200 dark:border-green-700" },
  pending:       { label: "Under Review",     cls: "bg-yellow-100 text-yellow-700",icon: "bx bx-time-five",       bg: "bg-yellow-50 dark:bg-yellow-900/20",border: "border-yellow-200 dark:border-yellow-700"},
  rejected:      { label: "Rejected",         cls: "bg-red-100 text-red-600",      icon: "bx bx-x-circle",        bg: "bg-red-50 dark:bg-red-900/20",     border: "border-red-200 dark:border-red-700"    },
  not_submitted: { label: "Not Submitted",    cls: "bg-gray-100 text-gray-600",    icon: "bx bx-upload",          bg: "bg-gray-50 dark:bg-zinc-800",      border: "border-gray-200 dark:border-zinc-700"  },
};

const DEMO_KYC_STATUS: KycStatus = "verified";

const AgentProfile: FC = () => {
  const { user } = useAuth();
  const [activeTab, setTab]     = useState<Tab>("profile");
  const [editing,   setEditing] = useState(false);
  const [saved,     setSaved]   = useState(false);

  const roleLabel = ROLE_LABEL[user?.role ?? ""] ?? "Agent";
  const kyc       = KYC_STYLE[DEMO_KYC_STATUS];

  const [form, setForm] = useState({
    name:         user?.name      ?? "Jean Bosco Niyonzima",
    email:        user?.email     ?? "jean.bosco@example.com",
    phone:        user?.phone     ?? "+250 788 001 001",
    location:     "Kigali, Rwanda",
    language:     "English",
    notifications:"all",
  });
  const [saved_form, setSavedForm] = useState(form);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedForm(form);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleCancel = () => {
    setForm(saved_form);
    setEditing(false);
  };

  return (
    <Fragment>
      <Pageheader currentpage="My Profile" activepage="My Workspace" mainpage="My Profile" />

      <div className="space-y-5">

        {/* ── Saved confirmation ── */}
        {saved && (
          <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-2xl px-5 py-3">
            <i className="bx bx-check-circle text-green-600 text-xl flex-shrink-0"></i>
            <p className="text-sm font-semibold text-green-700 dark:text-green-300">Profile updated successfully.</p>
          </div>
        )}

        {/* ── Profile header ── */}
        <div className="bg-gradient-to-br from-primary via-indigo-600 to-purple-700 rounded-[18px] p-6 text-white flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0 text-2xl font-extrabold">
            {(form.name || "A").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-extrabold leading-tight truncate">{form.name}</h2>
            <p className="text-sm text-white/70 mt-0.5">{roleLabel}</p>
            <p className="text-sm text-white/60 mt-0.5 truncate">{form.phone}</p>
          </div>
          <div className="flex-shrink-0">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 ${kyc.cls}`}>
              <i className={kyc.icon}></i>
              {kyc.label}
            </span>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-2">
          {([
            { key: "profile",  label: "My Details"   },
            { key: "kyc",      label: "Verification"  },
            { key: "security", label: "Security"      },
          ] as { key: Tab; label: string }[]).map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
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
            PROFILE TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Form */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold text-gray-800 dark:text-white">Personal Information</h2>
                  <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">Your account details and contact info</p>
                </div>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                  >
                    <i className="bx bx-edit text-base"></i> Edit
                  </button>
                )}
              </div>

              {!editing ? (
                <div className="space-y-4">
                  {[
                    { label: "Full Name",   value: form.name,     icon: "bx bx-user"         },
                    { label: "Email",       value: form.email,    icon: "bx bx-envelope"      },
                    { label: "Phone",       value: form.phone,    icon: "bx bx-phone"         },
                    { label: "Location",    value: form.location, icon: "bx bx-map"           },
                    { label: "Language",    value: form.language, icon: "bx bx-globe"         },
                    { label: "Role",        value: roleLabel,     icon: "bx bx-id-card"       },
                  ].map(f => (
                    <div key={f.label} className="flex items-center gap-4 py-3 border-b border-gray-50 dark:border-zinc-800 last:border-0">
                      <div className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                        <i className={`${f.icon} text-gray-500 dark:text-zinc-400 text-base`}></i>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-gray-400 dark:text-zinc-500">{f.label}</p>
                        <p className="text-sm font-semibold text-gray-800 dark:text-white mt-0.5">{f.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSave} className="space-y-4">
                  {[
                    { label: "Full Name", field: "name",     type: "text",  icon: "bx bx-user"     },
                    { label: "Email",     field: "email",    type: "email", icon: "bx bx-envelope"  },
                    { label: "Phone",     field: "phone",    type: "tel",   icon: "bx bx-phone"     },
                    { label: "Location",  field: "location", type: "text",  icon: "bx bx-map"       },
                  ].map(f => (
                    <div key={f.field}>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">{f.label}</label>
                      <div className="relative">
                        <i className={`${f.icon} absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base`}></i>
                        <input
                          type={f.type}
                          value={(form as any)[f.field]}
                          onChange={e => setForm(prev => ({ ...prev, [f.field]: e.target.value }))}
                          className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-xl pl-9 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                        />
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="flex-1 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold transition"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Side info */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
                <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">Account Info</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-zinc-500">Account ID</span>
                    <span className="font-mono text-xs text-gray-600 dark:text-zinc-300">{user?.id ?? "AGT-00001"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-zinc-500">Username</span>
                    <span className="font-semibold text-gray-700 dark:text-zinc-300">{user?.username ?? "j.bosco"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-zinc-500">Role</span>
                    <span className="font-semibold text-gray-700 dark:text-zinc-300">{roleLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 dark:text-zinc-500">Status</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">Active</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-5">
                <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">Quick Stats</p>
                <div className="space-y-2 text-sm">
                  {[
                    { label: "Member Since",    value: "Jan 2025"  },
                    { label: "Total Transactions", value: "1,234"  },
                    { label: "Avg Daily Volume",   value: "RWF 42k"},
                    { label: "Float Advances",     value: "3"      },
                  ].map(s => (
                    <div key={s.label} className="flex justify-between">
                      <span className="text-gray-400 dark:text-zinc-500">{s.label}</span>
                      <span className="font-semibold text-gray-700 dark:text-zinc-300">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════
            KYC / VERIFICATION TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "kyc" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            <div className={`${kyc.bg} border ${kyc.border} rounded-[14px] p-6`}>
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-white/60 dark:bg-white/10 flex items-center justify-center">
                  <i className={`${kyc.icon} text-3xl ${kyc.cls.split(" ")[1]}`}></i>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">Verification Status</p>
                  <p className={`text-xl font-extrabold mt-0.5 ${kyc.cls.split(" ")[1]}`}>{kyc.label}</p>
                </div>
              </div>

              {DEMO_KYC_STATUS === "verified" && (
                <div className="space-y-3">
                  {[
                    { label: "National ID",     status: "verified", date: "Jan 15, 2025" },
                    { label: "Business Photo",  status: "verified", date: "Jan 15, 2025" },
                    { label: "Proof of Address",status: "verified", date: "Jan 15, 2025" },
                    { label: "Phone Number",    status: "verified", date: "Jan 10, 2025" },
                  ].map(d => (
                    <div key={d.label} className="flex items-center justify-between bg-white/60 dark:bg-white/5 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-3">
                        <i className="bx bx-check-circle text-green-500 text-lg"></i>
                        <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">{d.label}</span>
                      </div>
                      <span className="text-xs text-gray-400">{d.date}</span>
                    </div>
                  ))}
                </div>
              )}

              {DEMO_KYC_STATUS === "not_submitted" && (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600 dark:text-zinc-300">
                    Complete your identity verification to unlock all features including higher float limits and loan eligibility.
                  </p>
                  <div className="space-y-2">
                    {["National ID (front & back)", "A clear photo of yourself", "Proof of business address"].map(d => (
                      <div key={d} className="flex items-center gap-2 text-sm text-gray-600 dark:text-zinc-300">
                        <i className="bx bx-upload text-gray-400 text-base flex-shrink-0"></i>
                        {d}
                      </div>
                    ))}
                  </div>
                  <button className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold text-sm transition flex items-center justify-center gap-2">
                    <i className="bx bx-upload text-lg"></i> Start Verification
                  </button>
                </div>
              )}

              {DEMO_KYC_STATUS === "pending" && (
                <p className="text-sm text-yellow-700 dark:text-yellow-400">
                  Your documents are being reviewed. This usually takes 1–2 business days. We'll notify you by SMS once complete.
                </p>
              )}

              {DEMO_KYC_STATUS === "rejected" && (
                <div className="space-y-3">
                  <p className="text-sm text-red-700 dark:text-red-400">
                    Some of your documents were rejected. Please re-submit with the corrections below.
                  </p>
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-3 text-xs text-red-700 dark:text-red-400">
                    The National ID photo was too blurry. Please upload a clear, well-lit photo.
                  </div>
                  <button className="w-full bg-red-600 hover:bg-red-700 text-white rounded-xl py-3 font-semibold text-sm transition flex items-center justify-center gap-2">
                    <i className="bx bx-refresh text-lg"></i> Re-submit Documents
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
              <p className="text-sm font-bold text-gray-800 dark:text-white mb-4">Why verification matters</p>
              <div className="space-y-4">
                {[
                  { icon: "bx bx-trending-up",   label: "Higher float limits",   desc: "Verified agents get access to higher float and loan amounts." },
                  { icon: "bx bx-shield-check",   label: "Trusted status",        desc: "Customers trust verified agents more and prefer doing business with them." },
                  { icon: "bx bx-money-withdraw", label: "Loan eligibility",      desc: "You must be fully verified to access float advances." },
                  { icon: "bx bx-lock-open-alt",  label: "Fewer restrictions",    desc: "Unverified accounts have lower daily transaction limits." },
                ].map((b, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <i className={`${b.icon} text-blue-600 text-base`}></i>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">{b.label}</p>
                      <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════
            SECURITY TAB
        ══════════════════════════════════════════════ */}
        {activeTab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
              <h2 className="text-base font-bold text-gray-800 dark:text-white mb-1">Change PIN</h2>
              <p className="text-sm text-gray-400 dark:text-zinc-400 mb-5">Your agent PIN is used to authorise transactions.</p>
              <div className="space-y-4">
                {["Current PIN", "New PIN", "Confirm New PIN"].map(label => (
                  <div key={label}>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-zinc-300 mb-1.5">{label}</label>
                    <input
                      type="password"
                      placeholder="••••••"
                      maxLength={6}
                      className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white rounded-xl px-4 py-2.5 text-sm tracking-widest focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none"
                    />
                  </div>
                ))}
                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 font-semibold text-sm transition">
                  Update PIN
                </button>
              </div>
            </div>
            <div className="bg-white dark:bg-zinc-900 rounded-[14px] border border-gray-100 dark:border-zinc-700 shadow-sm p-6">
              <h2 className="text-base font-bold text-gray-800 dark:text-white mb-4">Security Settings</h2>
              <div className="space-y-4">
                {[
                  { label: "SMS confirmation for transactions", sub: "Get a code for every transaction above RWF 10,000", enabled: true  },
                  { label: "Login alerts",                      sub: "Get notified when your account is accessed",       enabled: true  },
                  { label: "Unusual activity alerts",           sub: "Notify me of suspicious transactions",             enabled: false },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between py-3 border-b border-gray-50 dark:border-zinc-800 last:border-0">
                    <div className="flex-1 pr-4">
                      <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">{s.label}</p>
                      <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{s.sub}</p>
                    </div>
                    <button className={`relative w-11 h-6 rounded-full transition ${s.enabled ? "bg-blue-600" : "bg-gray-300 dark:bg-zinc-600"}`}>
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${s.enabled ? "left-5" : "left-0.5"}`}></span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </Fragment>
  );
};

export default AgentProfile;
