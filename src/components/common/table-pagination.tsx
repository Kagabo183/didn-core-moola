import { FC } from "react";

interface TablePaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onChange: (page: number) => void;
  itemLabel?: string;
}

const getPageWindow = (page: number, totalPages: number) => {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1);

  if (page <= 3) return [1, 2, 3, 4, 5];
  if (page >= totalPages - 2) return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [page - 2, page - 1, page, page + 1, page + 2];
};

const TablePagination: FC<TablePaginationProps> = ({
  page,
  totalPages,
  totalItems,
  pageSize,
  onChange,
  itemLabel = "items",
}) => {
  if (totalItems === 0) return null;

  const pageWindow = getPageWindow(page, totalPages);

  return (
    <div className="px-4 py-3 border-t border-gray-100 dark:border-defaultborder/10 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p className="text-xs text-gray-500 dark:text-white/50">
        Showing <span className="font-semibold">{(page - 1) * pageSize + 1}</span> to <span className="font-semibold">{Math.min(page * pageSize, totalItems)}</span> of <span className="font-semibold">{totalItems}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(1)}
          disabled={page === 1}
          className="px-2 py-1 rounded border border-gray-200 dark:border-defaultborder/10 text-xs text-gray-600 dark:text-white/70 disabled:opacity-40"
        >
          First
        </button>
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="px-2 py-1 rounded border border-gray-200 dark:border-defaultborder/10 text-xs text-gray-600 dark:text-white/70 disabled:opacity-40"
        >
          Prev
        </button>

        {pageWindow.map((pageNumber) => (
          <button
            key={pageNumber}
            onClick={() => onChange(pageNumber)}
            className={`px-2.5 py-1 rounded text-xs font-semibold border ${pageNumber === page
              ? "bg-indigo-600 text-white border-indigo-600"
              : "border-gray-200 dark:border-defaultborder/10 text-gray-600 dark:text-white/70"}`}
          >
            {pageNumber}
          </button>
        ))}

        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="px-2 py-1 rounded border border-gray-200 dark:border-defaultborder/10 text-xs text-gray-600 dark:text-white/70 disabled:opacity-40"
        >
          Next
        </button>
        <button
          onClick={() => onChange(totalPages)}
          disabled={page === totalPages}
          className="px-2 py-1 rounded border border-gray-200 dark:border-defaultborder/10 text-xs text-gray-600 dark:text-white/70 disabled:opacity-40"
        >
          Last
        </button>
      </div>
    </div>
  );
};

export default TablePagination;
