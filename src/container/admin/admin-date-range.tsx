import { createContext, FC, ReactNode, useContext, useEffect, useMemo, useState } from "react";

export type AdminDateRange = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

export const ADMIN_DATE_RANGE_OPTIONS: Array<{ value: AdminDateRange; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

const STORAGE_KEY = "admin_date_range";

interface AdminDateRangeContextValue {
  selectedRange: AdminDateRange;
  setSelectedRange: (range: AdminDateRange) => void;
}

const AdminDateRangeContext = createContext<AdminDateRangeContextValue | undefined>(undefined);

export const getRangeStart = (selectedRange: AdminDateRange, now = new Date()) => {
  const start = new Date(now);

  if (selectedRange === "daily") {
    start.setHours(0, 0, 0, 0);
    return start;
  }

  if (selectedRange === "weekly") {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  if (selectedRange === "monthly") {
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  if (selectedRange === "quarterly") {
    start.setDate(start.getDate() - 89);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  start.setMonth(start.getMonth() - 11, 1);
  start.setHours(0, 0, 0, 0);
  return start;
};

export const filterByAdminRange = <T,>(
  items: T[],
  selectedRange: AdminDateRange,
  getDateValue: (item: T) => string | Date,
) => {
  const now = new Date();
  const start = getRangeStart(selectedRange, now);

  return items.filter((item) => {
    const rawDate = getDateValue(item);
    const normalizedDate = typeof rawDate === "string" && rawDate.includes(" ") && !rawDate.includes("T")
      ? rawDate.replace(" ", "T")
      : rawDate;
    const parsedDate = normalizedDate instanceof Date ? normalizedDate : new Date(normalizedDate);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate >= start && parsedDate <= now;
  });
};

export const getRangeMeta = (selectedRange: AdminDateRange) => {
  if (selectedRange === "daily") {
    return {
      label: "Today",
      shortLabel: "Daily",
      comparisonText: "Today overview",
    };
  }

  if (selectedRange === "weekly") {
    return {
      label: "This Week",
      shortLabel: "Weekly",
      comparisonText: "Last 7 days",
    };
  }

  if (selectedRange === "monthly") {
    return {
      label: "This Month",
      shortLabel: "Monthly",
      comparisonText: "Last 30 days",
    };
  }

  if (selectedRange === "quarterly") {
    return {
      label: "This Quarter",
      shortLabel: "Quarterly",
      comparisonText: "Last 90 days",
    };
  }

  return {
    label: "This Year",
    shortLabel: "Yearly",
    comparisonText: "Last 12 months",
  };
};

export const AdminDateRangeProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedRange, setSelectedRange] = useState<AdminDateRange>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "daily" || saved === "weekly" || saved === "monthly" || saved === "quarterly" || saved === "yearly") {
      return saved;
    }
    return "monthly";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, selectedRange);
  }, [selectedRange]);

  const value = useMemo(() => ({ selectedRange, setSelectedRange }), [selectedRange]);

  return <AdminDateRangeContext.Provider value={value}>{children}</AdminDateRangeContext.Provider>;
};

export const useAdminDateRange = () => {
  const context = useContext(AdminDateRangeContext);
  if (!context) {
    throw new Error("useAdminDateRange must be used within AdminDateRangeProvider");
  }
  return context;
};

export const AdminDateRangeBar: FC<{ description?: string }> = ({ description }) => {
  const { selectedRange, setSelectedRange } = useAdminDateRange();

  return (
    <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-white">Dashboard Filters</p>
          <p className="text-xs text-gray-600 dark:text-white/70 mt-1">
            {description ?? "Use one shared time range across all admin pages."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ADMIN_DATE_RANGE_OPTIONS.map((option) => {
            const activeOption = option.value === selectedRange;
            return (
              <button
                key={option.value}
                onClick={() => setSelectedRange(option.value)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition border ${activeOption
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20"
                  : "bg-white dark:bg-bodybg text-gray-800 dark:text-white/85 border-gray-300 dark:border-defaultborder/20 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};