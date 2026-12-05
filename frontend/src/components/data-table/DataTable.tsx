import React, { useMemo, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from '@tanstack/react-table';
import Fuse, { type IFuseOptions } from 'fuse.js';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { t } from '../../i18n';
import { cn } from '../../lib/utils';
import { Button, Input } from '../ui/primitives';

interface DataTableProps<TData extends object> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  fuseKeys?: IFuseOptions<TData>['keys'];
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  toolbarRight?: React.ReactNode;
  pageSize?: number;
  emptyMessage?: string;
}

export function DataTable<TData extends object>({
  data,
  columns,
  fuseKeys,
  searchPlaceholder,
  onRowClick,
  toolbarRight,
  pageSize = 8,
  emptyMessage,
}: DataTableProps<TData>) {
  const { lang } = useAppPreferences();
  const [query, setQuery] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const fuse = useMemo(() => {
    if (!fuseKeys || fuseKeys.length === 0) return null;
    return new Fuse(data, {
      keys: fuseKeys,
      threshold: 0.34,
      ignoreLocation: true,
    });
  }, [data, fuseKeys]);

  const filteredData = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return data;
    if (fuse) {
      return fuse.search(trimmed).map((res) => res.item);
    }
    const lower = trimmed.toLowerCase();
    return data.filter((item) => JSON.stringify(item).toLowerCase().includes(lower));
  }, [data, query, fuse]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      columnVisibility,
    },
    initialState: {
      pagination: {
        pageSize,
      },
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder || t(lang, 'searchPlaceholder')}
            className="pl-8"
          />
          {query && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-indigo-500">
              {filteredData.length} {t(lang, 'hits')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toolbarRight}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="sm">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {t(lang, 'columns')}
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[165px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                {table
                  .getAllLeafColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => (
                    <DropdownMenu.CheckboxItem
                      key={col.id}
                      checked={col.getIsVisible()}
                      onCheckedChange={(val) => col.toggleVisibility(Boolean(val))}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer outline-none dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="capitalize">{col.id.replace(/_/g, ' ')}</span>
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          col.getIsVisible() ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
                        )}
                      />
                    </DropdownMenu.CheckboxItem>
                  ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      {/* Table Surface */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800/90 dark:bg-[#0D1324]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="border-b border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        className={cn(
                          'px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none',
                          canSort && 'cursor-pointer hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        {header.isPlaceholder ? null : (
                          <div className="inline-flex items-center gap-1.5">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {canSort && (
                              <span className="text-slate-400">
                                {sorted === 'asc' ? (
                                  <ArrowUp className="w-3 h-3 text-indigo-500" />
                                ) : sorted === 'desc' ? (
                                  <ArrowDown className="w-3 h-3 text-indigo-500" />
                                ) : (
                                  <ArrowUpDown className="w-3 h-3 opacity-50" />
                                )}
                              </span>
                            )}
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-[13px]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-10 text-center text-xs text-slate-400"
                  >
                    {emptyMessage || t(lang, 'noRecords')}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {table.getPageCount() > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200/80 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              {t(lang, 'pageOf')} {table.getState().pagination.pageIndex + 1} {t(lang, 'of')}{' '}
              {table.getPageCount()} · {filteredData.length} {t(lang, 'total')}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
