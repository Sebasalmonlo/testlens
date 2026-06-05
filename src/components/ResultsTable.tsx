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
  onResultsChange?: (results: FeatureGroup[]) => void;
}

interface EditableTestCaseRow extends TestCaseRow {
  featureIndex: number;
  testCaseIndex: number;
}

export function ResultsTable({ results, onResultsChange }: ResultsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const rows = useMemo(() => flattenFeatureGroups(results), [results]);

  const columns = useMemo<ColumnDef<EditableTestCaseRow>[]>(
    () => [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'feature', header: 'Feature' },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <input
            className="table-input"
            value={row.original.category}
            onChange={(event) =>
              updateTestCase(row.original.featureIndex, row.original.testCaseIndex, 'category', event.target.value)
            }
          />
        ),
      },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => (
          <input
            className="table-input title-input"
            value={row.original.title}
            onChange={(event) =>
              updateTestCase(row.original.featureIndex, row.original.testCaseIndex, 'title', event.target.value)
            }
          />
        ),
      },
      {
        accessorKey: 'expectedResult',
        header: 'Expected Result',
        cell: ({ row }) => (
          <textarea
            className="table-input table-textarea"
            value={row.original.expectedResult}
            onChange={(event) =>
              updateTestCase(
                row.original.featureIndex,
                row.original.testCaseIndex,
                'expectedResult',
                event.target.value,
              )
            }
          />
        ),
      },
    ],
    [results, onResultsChange],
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

  function updateTestCase(
    featureIndex: number,
    testCaseIndex: number,
    field: 'title' | 'expectedResult' | 'category',
    value: string,
  ) {
    if (!onResultsChange) {
      return;
    }

    onResultsChange(
      results.map((group, currentFeatureIndex) => {
        if (currentFeatureIndex !== featureIndex) {
          return group;
        }

        return {
          ...group,
          testCases: group.testCases.map((testCase, currentTestCaseIndex) =>
            currentTestCaseIndex === testCaseIndex ? { ...testCase, [field]: value } : testCase,
          ),
        };
      }),
    );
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

function flattenFeatureGroups(results: FeatureGroup[]): EditableTestCaseRow[] {
  return results.flatMap((group, featureIndex) =>
    group.testCases.map((testCase, testCaseIndex) => ({
      ...testCase,
      feature: group.feature,
      featureIndex,
      testCaseIndex,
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
