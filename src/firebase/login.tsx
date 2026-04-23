import { FC, Fragment, useEffect, useState } from "react";
import { connect } from "react-redux";
import { ThemeChanger } from "../redux/action";
import { useNavigate } from "react-router-dom";
import { LocalStorageBackup } from "../components/ui/data/switcherdata/switcherdata";
import { useAuth, roleDefaultPath } from "../components/common/contextapi";
import { seedUsers, authenticateUser } from "../lib/localUsers";

const Login: FC = ({ ThemeChanger }: any) => {
  const { setpageloading, setUser } = useAuth();
  const navigate = useNavigate();
  const base = import.meta.env.BASE_URL;

  const [data, setData]       = useState({ username: "", password: "" });
  const [err,  setErr]        = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    LocalStorageBackup(ThemeChanger, setpageloading);
    seedUsers();
  }, []);

  const changeHandler = (e: React.ChangeEvent<HTMLInputElement>) => {
    setData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErr("");
  };

  const loginHandler = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    const { username, password } = data;

    if (!username.trim() || !password) {
      setErr("Please enter your username and password.");
      setLoading(false);
      return;
    }

    const user = authenticateUser(username, password);

    if (!user) {
      setErr("Invalid username or password.");
      setLoading(false);
      return;
    }

    setUser(user);
    localStorage.setItem("userData", JSON.stringify(user));
    navigate(roleDefaultPath(user.role, base));
  };

  return (
    <Fragment>
      <div className="min-h-screen flex bg-gray-50 dark:bg-bodybg">

        {/* Left branding panel */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden bg-gradient-to-br from-primary via-purple-600 to-pink-600">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 -left-4 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob" />
            <div className="absolute top-0 -right-4 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob animation-delay-2000" />
            <div className="absolute -bottom-8 left-20 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-xl animate-blob animation-delay-4000" />
          </div>
          <div className="relative z-10 flex flex-col justify-center items-center w-full p-12 text-white">
            <div className="max-w-md text-center">
              <div className="mb-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-lg rounded-xl mb-6 shadow-2xl">
                  <span className="text-white text-5xl font-extrabold leading-none tracking-tight">M</span>
                </div>
                <h1 className="text-4xl font-bold mb-3 tracking-tight">MoolaCore</h1>
                <div className="h-1 w-16 bg-white/70 mx-auto rounded-full mb-6" />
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

        {/* Right form panel */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">

            {/* Mobile logo */}
            <div className="lg:hidden text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-xl mb-4 shadow-lg">
                <span className="text-white text-4xl font-extrabold leading-none">M</span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">MoolaCore</h1>
            </div>

            <div className="bg-white dark:bg-bodybg rounded-2xl shadow-2xl p-8 space-y-6 border border-gray-100 dark:border-defaultborder/10">
              <div className="text-center space-y-1">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Welcome Back</h2>
                <p className="text-gray-500 dark:text-white/60 text-sm">Sign in with your credentials</p>
              </div>

              {err && (
                <div className="bg-red-50 dark:bg-red-500/10 border-l-4 border-red-500 px-4 py-3 rounded-lg flex items-center gap-3">
                  <i className="bx bx-error-circle text-red-500 text-lg flex-shrink-0"></i>
                  <p className="text-red-700 dark:text-red-400 text-sm font-medium">{err}</p>
                </div>
              )}

              <form onSubmit={loginHandler} className="space-y-5">
                {/* Username */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-white/80">Username</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <i className="bx bx-user text-gray-400 text-xl"></i>
                    </div>
                    <input
                      type="text"
                      name="username"
                      autoComplete="username"
                      autoFocus
                      className="form-control form-control-lg w-full !rounded-xl pl-10 border-gray-300 dark:border-defaultborder/20 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your username"
                      value={data.username}
                      onChange={changeHandler}
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-white/80">Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <i className="bx bx-lock-alt text-gray-400 text-xl"></i>
                    </div>
                    <input
                      type={showPw ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      className="form-control form-control-lg w-full !rounded-xl pl-10 pr-12 border-gray-300 dark:border-defaultborder/20 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                      placeholder="Enter your password"
                      value={data.password}
                      onChange={changeHandler}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(s => !s)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-white/80"
                    >
                      <i className={`${showPw ? "bx bx-show" : "bx bx-hide"} text-xl`}></i>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-primary via-purple-600 to-pink-600 text-white font-semibold py-3.5 rounded-xl hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60 disabled:cursor-not-allowed disabled:scale-100"
                >
                  {loading ? "Signing in…" : "Sign In"}
                </button>
              </form>

              <div className="pt-4 border-t border-gray-100 dark:border-defaultborder/10 text-center">
                <p className="text-xs text-gray-400 dark:text-white/40">© 2026 MoolaCore · DDIN Network</p>
              </div>
            </div>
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
