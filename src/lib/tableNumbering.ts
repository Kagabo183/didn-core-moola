export const getRowNumber = (index: number, currentPage = 1, pageSize = 10): number =>
  (currentPage - 1) * pageSize + index + 1;

export const TABLE_NO_HEADER_CLASS = "table-no-col px-2 py-2 text-center text-xs font-semibold text-gray-500 uppercase whitespace-nowrap";
export const TABLE_NO_CELL_CLASS = "table-no-col px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-white/80 whitespace-nowrap";
