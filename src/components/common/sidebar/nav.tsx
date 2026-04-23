const Icon = (cls: string) => <i className={`${cls} side-menu__icon`}></i>;

// Icon set
const IOverview    = Icon("bx bx-grid-alt");
const IFloat       = Icon("bx bx-wallet-alt");
const IActivity    = Icon("bx bx-receipt");
const IAnalytics   = Icon("bx bx-bar-chart-alt-2");
const ILoans       = Icon("bx bx-money-withdraw");
const IEarnings    = Icon("bx bx-dollar-circle");
const ISupport     = Icon("bx bx-support");
const IProfile     = Icon("bx bx-user-circle");
const IAgents      = Icon("bx bx-group");
const INetwork     = Icon("bx bx-sitemap");
const IReports     = Icon("bx bx-file-blank");
const IMap         = Icon("bx bx-map-alt");
const IDashboard   = Icon("bx bx-tachometer");
const IUsers       = Icon("bx bx-user-pin");
const IKyc         = Icon("bx bx-id-card");
const IFraud       = Icon("bx bx-shield-x");
const IAudit       = Icon("bx bx-file-find");
const ILoansAdmin  = Icon("bx bx-money");
const IFinance     = Icon("bx bx-line-chart");
const IIssue       = Icon("bx bx-error-circle");
const IRecruit     = Icon("bx bx-user-plus");

export type NavRole =
  | "super_admin"
  | "agent_network_manager"
  | "finance"
  | "territory_coordinator"
  | "sector_champion"
  | "agent";

// ─── Menu Items ───────────────────────────────────────────────────────────────
export const MenuItems: any = [

  // ═══════════════════════════════════════════════════════════════════════════
  // SUPER ADMIN
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "SYSTEM", roles: ["super_admin"] as NavRole[] },
  { icon: IDashboard, title: "Dashboard",      type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/dashboard`,  roles: ["super_admin"] as NavRole[] },

  { menutitle: "USER MANAGEMENT", roles: ["super_admin"] as NavRole[] },
  { icon: IUsers,    title: "All Users",        type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/users`,      roles: ["super_admin"] as NavRole[] },
  { icon: IKyc,      title: "KYC Approvals",    type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/kyc`,        roles: ["super_admin"] as NavRole[] },
  { icon: IRecruit,  title: "Network Management", type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/dashboard`,roles: ["super_admin"] as NavRole[] },

  { menutitle: "RISK & COMPLIANCE", roles: ["super_admin"] as NavRole[] },
  { icon: IFraud,    title: "Fraud Alerts",     type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/fraud`,      roles: ["super_admin"] as NavRole[] },
  { icon: IAudit,    title: "Audit Log",        type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/audit`,      roles: ["super_admin"] as NavRole[] },

  { menutitle: "FINANCE", roles: ["super_admin"] as NavRole[] },
  { icon: IFloat,     title: "Float Management",type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/float`,         roles: ["super_admin"] as NavRole[] },
  { icon: IActivity,  title: "Transactions",    type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/transactions`,   roles: ["super_admin"] as NavRole[] },
  { icon: IReports,   title: "Reports",         type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/reports`,        roles: ["super_admin"] as NavRole[] },
  { icon: ILoansAdmin,title: "Loan Management", type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}admin/loans`,          roles: ["super_admin"] as NavRole[] },

  // ═══════════════════════════════════════════════════════════════════════════
  // AGENT NETWORK MANAGER
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "NETWORK OVERVIEW", roles: ["agent_network_manager"] as NavRole[] },
  { icon: IDashboard, title: "Dashboard",       type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/dashboard`,    roles: ["agent_network_manager"] as NavRole[] },
  { icon: INetwork,   title: "Coordinators",   type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/coordinators`,  roles: ["agent_network_manager"] as NavRole[] },
  { icon: IAgents,    title: "All Agents",      type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/agents`,        roles: ["agent_network_manager"] as NavRole[] },

  { menutitle: "MANAGEMENT", roles: ["agent_network_manager"] as NavRole[] },
  { icon: IRecruit,   title: "Recruit Agent",  type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/recruitment`,   roles: ["agent_network_manager"] as NavRole[] },
  { icon: IAnalytics, title: "Performance",     type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/performance`,   roles: ["agent_network_manager"] as NavRole[] },
  { icon: IIssue,     title: "Issues",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/issues`,          roles: ["agent_network_manager"] as NavRole[] },
  { icon: IReports,   title: "Reports",         type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/reports`,         roles: ["agent_network_manager"] as NavRole[] },

  // ═══════════════════════════════════════════════════════════════════════════
  // FINANCE
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "FINANCIAL OVERVIEW", roles: ["finance"] as NavRole[] },
  { icon: IFinance,   title: "Finance Dashboard",  type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}finance/dashboard`,      roles: ["finance"] as NavRole[] },
  { icon: IFloat,     title: "Float Management",   type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}finance/float`,           roles: ["finance"] as NavRole[] },
  { icon: IActivity,  title: "Transactions",       type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}finance/transactions`,    roles: ["finance"] as NavRole[] },
  { icon: IReports,   title: "Reconciliation",     type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}finance/reconciliation`,  roles: ["finance"] as NavRole[] },
  { icon: IIssue,     title: "Inconsistencies",    type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}finance/issues`,          roles: ["finance"] as NavRole[] },

  // ═══════════════════════════════════════════════════════════════════════════
  // TERRITORY COORDINATOR
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "MAIN", roles: ["territory_coordinator"] as NavRole[] },
  { icon: IDashboard, title: "Dashboard",       type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}tc/dashboard`, roles: ["territory_coordinator"] as NavRole[] },

  { menutitle: "PEOPLE", roles: ["territory_coordinator"] as NavRole[] },
  { icon: INetwork,   title: "Sector Champions",type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}tc/sectors`,   roles: ["territory_coordinator"] as NavRole[] },
  { icon: IAgents,    title: "Agents",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}tc/agents`,    roles: ["territory_coordinator"] as NavRole[] },

  { menutitle: "FLOAT", roles: ["territory_coordinator"] as NavRole[] },
  { icon: IFloat,     title: "Float Management",type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}tc/float`,     roles: ["territory_coordinator"] as NavRole[] },

  { menutitle: "MONITORING", roles: ["territory_coordinator"] as NavRole[] },
  { icon: IIssue,     title: "Issues",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/issues`, roles: ["territory_coordinator"] as NavRole[] },

  { menutitle: "REPORTS", roles: ["territory_coordinator"] as NavRole[] },
  { icon: IReports,   title: "Reports",         type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}tc/reports`,   roles: ["territory_coordinator"] as NavRole[] },

  { menutitle: "ACCOUNT", roles: ["territory_coordinator"] as NavRole[] },
  { icon: IProfile,   title: "My Profile",      type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/profile`,roles: ["territory_coordinator"] as NavRole[] },

  // ═══════════════════════════════════════════════════════════════════════════
  // SECTOR CHAMPION
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "MY SECTOR", roles: ["sector_champion"] as NavRole[] },
  { icon: IOverview,  title: "Sector Overview", type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}sc/dashboard`,       roles: ["sector_champion"] as NavRole[] },
  { icon: IAgents,    title: "Agents",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}sc/agents`,          roles: ["sector_champion"] as NavRole[] },
  { icon: IFloat,     title: "Float Management",type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}sc/float`,           roles: ["sector_champion"] as NavRole[] },

  { menutitle: "ANALYTICS", roles: ["sector_champion"] as NavRole[] },
  { icon: IAnalytics, title: "Analytics",       type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}sc/analytics`,       roles: ["sector_champion"] as NavRole[] },
  { icon: IReports,   title: "Reports",         type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}sc/reports`,         roles: ["sector_champion"] as NavRole[] },
  { icon: IIssue,     title: "Issues",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/issues`,       roles: ["sector_champion"] as NavRole[] },
  { icon: IRecruit,   title: "Recruit Agent",   type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}network/recruitment`,roles: ["sector_champion"] as NavRole[] },

  { menutitle: "ACCOUNT", roles: ["sector_champion"] as NavRole[] },
  { icon: IProfile,   title: "My Profile",      type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/profile`,      roles: ["sector_champion"] as NavRole[] },

  // ═══════════════════════════════════════════════════════════════════════════
  // AGENT
  // ═══════════════════════════════════════════════════════════════════════════
  { menutitle: "MY BUSINESS", roles: ["agent"] as NavRole[] },
  { icon: IOverview,  title: "Business Overview",type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/workspace`,   roles: ["agent"] as NavRole[] },
  { icon: IFloat,     title: "Buy Float",        type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/float`,       roles: ["agent"] as NavRole[] },
  { icon: IActivity,  title: "Transactions",     type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/transactions`,roles: ["agent"] as NavRole[] },
  { icon: IAnalytics, title: "Performance",      type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/analytics`,   roles: ["agent"] as NavRole[] },

  { menutitle: "GROW", roles: ["agent"] as NavRole[] },
  { icon: ILoans,     title: "Borrow Float",     type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/loans`,       roles: ["agent"] as NavRole[] },
  { icon: IEarnings,  title: "Earnings",         type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/earnings`,    roles: ["agent"] as NavRole[] },

  { menutitle: "ACCOUNT", roles: ["agent"] as NavRole[] },
  { icon: ISupport,   title: "Support",          type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/support`,     roles: ["agent"] as NavRole[] },
  { icon: IProfile,   title: "My Profile",       type: "link", active: false, selected: false, path: `${import.meta.env.BASE_URL}agent/profile`,     roles: ["agent"] as NavRole[] },
];

export const getMenuByRole = (role: NavRole | string | null | undefined): any[] => {
  if (!role) return MenuItems;
  return MenuItems.filter((item: any) => !item.roles || (item.roles as NavRole[]).includes(role as NavRole));
};
