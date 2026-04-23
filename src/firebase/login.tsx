import { FC, Fragment, useEffect, useState } from "react";
import { connect } from "react-redux";
import { ThemeChanger } from "../redux/action";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { LocalStorageBackup } from "../components/ui/data/switcherdata/switcherdata";
import { useAuth, UserRole, roleDefaultPath } from "../components/common/contextapi";

const Login: FC = ({ ThemeChanger }: any) => {
  const { setpageloading, setAuthToken, setUser } = useAuth();
  const [passwordshow1, setpasswordshow1] = useState(false);
  const [err,  setError] = useState("");
  const [data, setData]  = useState({ username: "", password: "" });
  const navigate = useNavigate();
  const base = import.meta.env.BASE_URL;

  const changeHandler = (e: React.ChangeEvent<HTMLInputElement>) => {
    setData({ ...data, [e.target.name]: e.target.value });
    setError("");
  };

  const devLoginAs = (role: UserRole) => {
    const names: Record<UserRole, string> = {
      super_admin:           "Alice Nkurunziza",
      agent_network_manager: "Bertrand Habimana",
      finance:               "Christine Mukamana",
      territory_coordinator: "David Ndayishimiye",
      sector_champion:       "Emma Uwineza",
      agent:                 "Fabrice Nzeyimana",
    };
    const devUser = {
      id:           `dev-${role}`,
      name:         names[role],
      email:        `${role}@moolacore.local`,
      phone:        "+250 788 000 000",
      username:     role,
      role,
      territoryId:  role === "territory_coordinator" ? "TER-01" : undefined,
      sectorId:     role === "sector_champion"       ? "SEC-01" : undefined,
      agentId:      role === "agent"                 ? "AGT-001": undefined,
      isDevMode:    true,
    };
    setUser(devUser);
    localStorage.setItem("userData", JSON.stringify(devUser));
    navigate(roleDefaultPath(role, base));
  };

  const normaliseRole = (raw: string): UserRole => {
    const r = String(raw || "").toLowerCase().replace(/[^a-z_]/g, "");
    const map: Record<string, UserRole> = {
      super_admin:           "super_admin",
      superadmin:            "super_admin",
      admin:                 "super_admin",
      corporate:             "super_admin",
      staff:                 "super_admin",
      agent_network_manager: "agent_network_manager",
      networkmanager:        "agent_network_manager",
      network_manager:       "agent_network_manager",
      finance:               "finance",
      territory_coordinator: "territory_coordinator",
      master_agent:          "territory_coordinator",
      masteragent:           "territory_coordinator",
      sector_champion:       "sector_champion",
      agent:                 "sector_champion",
      sub_agent:             "agent",
      subagent:              "agent",
      field_agent:           "agent",
    };
    return map[r] ?? "agent";
  };

  const loginHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";
    const { username, password } = data;

    try {
      const res = await axios.post(
        `${apiBase}/api/v1/auth/login`,
        { username, password },
        { headers: { "Content-Type": "application/json" } },
      );

      if (res.data?.data) {
        const d    = res.data.data;
        const role = normaliseRole(d.role ?? d.category ?? "");
        const userObj = {
          id:       String(d.id   ?? ""),
          name:     String(d.name ?? d.username ?? username),
          email:    String(d.email ?? ""),
          phone:    String(d.phoneNumber ?? ""),
          username: String(d.username ?? username),
          role,
          territoryId: d.territoryId,
          sectorId:    d.sectorId,
          agentId:     d.agentId,
        };
        setUser(userObj);
        localStorage.setItem("userData", JSON.stringify(userObj));
        if (d.accessToken)  { setAuthToken(d.accessToken); localStorage.setItem("token", JSON.stringify(d.accessToken)); }
        if (d.refreshToken) { localStorage.setItem("refreshToken", JSON.stringify(d.refreshToken)); }
        navigate(roleDefaultPath(role, base));
      }
    } catch {
      // Demo fallback — any credentials work, assign territory_coordinator by default
      const role: UserRole = "territory_coordinator";
      const fallback = {
        id:          "demo",
        name:        data.username || "Demo User",
        email:       "demo@moolacore.local",
        phone:       "",
        username:    data.username || "demo",
        role,
        territoryId: "TER-01",
        isDevMode:   true,
      };
      setUser(fallback);
      localStorage.setItem("userData", JSON.stringify(fallback));
      navigate(roleDefaultPath(role, base));
    }
  };

  useEffect(() => {
    LocalStorageBackup(ThemeChanger, setpageloading);
  }, []);

  return (
    <Fragment>
      <div className="min-h-screen flex bg-gray-50 dark:bg-bodybg">
        {/* Left Branding Panel */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden bg-gradient-to-br from-primary via-purple-600 to-pink-600">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 -left-4 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob"></div>
            <div className="absolute top-0 -right-4 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob animation-delay-2000"></div>
            <div className="absolute -bottom-8 left-20 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob animation-delay-4000"></div>
          </div>
          <div className="relative z-10 flex flex-col justify-center items-center w-full p-12 text-white">
            <div className="max-w-md text-center">
              <div className="mb-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-lg rounded-xl mb-6 shadow-2xl">
                  <span className="text-white text-5xl font-extrabold leading-none tracking-tight">M</span>
                </div>
                <h1 className="text-4xl font-bold mb-3 tracking-tight">MoolaCore</h1>
                <div className="h-1 w-16 bg-white/70 mx-auto rounded-full mb-6"></div>
                <p className="text-lg text-white/90 leading-relaxed">
                  Agent Network Management Platform
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-8">
                {[["27+","Agents"],["3","Territories"],["RWF 3M+","Daily Volume"]].map(([val,lbl])=>(
                  <div key={lbl} className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
                    <p className="text-xl font-bold">{val}</p>
                    <p className="text-xs text-white/70 mt-0.5">{lbl}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            <div className="lg:hidden text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-xl mb-4 shadow-lg">
                <span className="text-white text-4xl font-extrabold leading-none">M</span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">MoolaCore</h1>
            </div>

            <div className="bg-white dark:bg-bodybg rounded-2xl shadow-2xl p-8 space-y-6 border border-gray-100 dark:border-defaultborder/10">
              <div className="text-center space-y-1">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Welcome Back</h2>
                <p className="text-gray-500 dark:text-white/60 text-sm">Sign in to continue</p>
              </div>

              {err && (
                <div className="bg-red-50 dark:bg-red-500/10 border-l-4 border-red-500 px-4 py-3 rounded-lg flex items-center gap-3">
                  <i className="ri-error-warning-line text-red-500 text-lg"></i>
                  <p className="text-red-700 dark:text-red-400 text-sm font-medium">{err}</p>
                </div>
              )}

              <form onSubmit={loginHandler} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-white/80">Username</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <i className="ri-user-line text-gray-400 text-lg"></i>
                    </div>
                    <input
                      type="text" name="username"
                      className="form-control form-control-lg w-full !rounded-xl pl-10 border-gray-300 dark:border-defaultborder/20 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                      onChange={changeHandler} value={data.username}
                      placeholder="Enter your username" required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-gray-700 dark:text-white/80">Password</label>
                    <Link to="#" className="text-sm font-medium text-primary hover:text-primary/80">Forgot password?</Link>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <i className="ri-lock-line text-gray-400 text-lg"></i>
                    </div>
                    <input
                      type={passwordshow1 ? "text" : "password"} name="password"
                      className="form-control form-control-lg w-full !rounded-xl pl-10 pr-12 border-gray-300 dark:border-defaultborder/20 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your password" value={data.password}
                      onChange={changeHandler} required
                    />
                    <button type="button" onClick={() => setpasswordshow1(!passwordshow1)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-white/80">
                      <i className={`${passwordshow1 ? "ri-eye-line" : "ri-eye-off-line"} text-xl`}></i>
                    </button>
                  </div>
                </div>

                <button type="submit"
                  className="w-full bg-gradient-to-r from-primary via-purple-600 to-pink-600 text-white font-semibold py-3.5 rounded-xl hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50">
                  Sign In
                </button>
              </form>

              <div className="pt-4 border-t border-gray-100 dark:border-defaultborder/10 text-center">
                <p className="text-xs text-gray-400 dark:text-white/40">© 2026 MoolaCore. All rights reserved.</p>
              </div>
            </div>

            {/* Dev Mode Role Switcher */}
            {import.meta.env.DEV && (
              <div className="mt-5 border border-dashed border-amber-400/60 rounded-xl p-4 bg-amber-50/60 dark:bg-amber-500/5">
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest mb-3 text-center">
                  Dev Mode — Quick Login
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { role: "super_admin"           as UserRole, label: "Super Admin",       sub: "Full system access",       color: "bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-500/20 dark:text-purple-300" },
                    { role: "agent_network_manager" as UserRole, label: "Network Manager",   sub: "Manage all network",       color: "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-500/20 dark:text-blue-300" },
                    { role: "finance"               as UserRole, label: "Finance",           sub: "Monitor money flows",      color: "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-500/20 dark:text-green-300" },
                    { role: "territory_coordinator" as UserRole, label: "Territory Coord.",  sub: "District level",           color: "bg-teal-100 text-teal-700 hover:bg-teal-200 dark:bg-teal-500/20 dark:text-teal-300" },
                    { role: "sector_champion"       as UserRole, label: "Sector Champion",   sub: "Sector level",             color: "bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-500/20 dark:text-orange-300" },
                    { role: "agent"                 as UserRole, label: "Agent",             sub: "Field operations",         color: "bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-500/20 dark:text-rose-300" },
                  ] as const).map(({ role, label, sub, color }) => (
                    <button key={role} type="button" onClick={() => devLoginAs(role)}
                      className={`flex flex-col items-start px-3 py-2.5 rounded-lg text-left transition-colors ${color}`}>
                      <span className="text-sm font-semibold leading-tight">{label}</span>
                      <span className="text-xs opacity-70 mt-0.5">{sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blob { 0%,100%{transform:translate(0,0) scale(1)} 25%{transform:translate(20px,-50px) scale(1.1)} 50%{transform:translate(-20px,20px) scale(0.9)} 75%{transform:translate(50px,50px) scale(1.05)} }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
      `}</style>
    </Fragment>
  );
};

const mapStateToProps = (state: any) => ({ local_variable: state });
export default connect(mapStateToProps, { ThemeChanger })(Login);
