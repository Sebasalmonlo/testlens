import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import type { FeatureGroup, TestCaseRow } from '../types';

interface ResultsTableProps {
  results: FeatureGroup[];
}

export function ResultsTable({ results }: ResultsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const rows = useMemo(() => flattenFeatureGroups(results), [results]);

  const columns = useMemo<ColumnDef<TestCaseRow>[]>(
    () => [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'feature', header: 'Feature' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'title', header: 'Title' },
      { accessorKey: 'expectedResult', header: 'Expected Result' },
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (rows.length === 0) {
    return <p className="empty-state">Generated test cases will appear here.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id}>
                  <button
                    className="sort-button"
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    <span>{getSortLabel(header.column.getIsSorted())}</span>
                  </button>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function flattenFeatureGroups(results: FeatureGroup[]): TestCaseRow[] {
  return results.flatMap((group) =>
    group.testCases.map((testCase) => ({
      ...testCase,
      feature: group.feature,
    })),
  );
}

function getSortLabel(direction: false | 'asc' | 'desc') {
  if (direction === 'asc') {
    return 'A-Z';
  }

  if (direction === 'desc') {
    return 'Z-A';
  }

  return '';
}
