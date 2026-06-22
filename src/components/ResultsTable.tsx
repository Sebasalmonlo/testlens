import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { useCallback, useMemo, useState } from 'react';
import type { AutomationStatus, FeatureGroup, TestCasePriority, TestCaseRow } from '../types';

interface ResultsTableProps {
  results: FeatureGroup[];
  onResultsChange?: (results: FeatureGroup[]) => void;
  emptyMessage?: string;
}

interface EditableTestCaseRow extends TestCaseRow {
  featureIndex: number;
  testCaseIndex: number;
}

const priorities: TestCasePriority[] = ['Low', 'Medium', 'High', 'Critical'];
const automationStatuses: AutomationStatus[] = [
  'Manual Only',
  'Candidate',
  'Needs Review',
  'Ready for Automation',
  'Automated',
];

export function ResultsTable({
  results,
  onResultsChange,
  emptyMessage = 'Generated test cases will appear here.',
}: ResultsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const rows = useMemo(() => flattenFeatureGroups(results), [results]);

  const updateTestCase = useCallback(
    (
      featureIndex: number,
      testCaseIndex: number,
      field: 'title' | 'expectedResult' | 'category' | 'priority' | 'automationStatus' | 'automationNotes',
      value: string,
    ) => {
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
    },
    [onResultsChange, results],
  );

  const columns = useMemo<ColumnDef<EditableTestCaseRow>[]>(
    () => [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'feature', header: 'Feature' },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({ row }) => (
          <select
            className="table-input compact-input"
            value={row.original.priority}
            onChange={(event) =>
              updateTestCase(row.original.featureIndex, row.original.testCaseIndex, 'priority', event.target.value)
            }
          >
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <input
            className="table-input compact-input"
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
        accessorKey: 'steps',
        header: 'Steps',
        cell: ({ row }) => <span className="steps-count">{row.original.steps.length} step(s)</span>,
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
      {
        accessorKey: 'automationStatus',
        header: 'Automation',
        cell: ({ row }) => (
          <select
            className="table-input automation-input"
            value={row.original.automationStatus}
            onChange={(event) =>
              updateTestCase(
                row.original.featureIndex,
                row.original.testCaseIndex,
                'automationStatus',
                event.target.value,
              )
            }
          >
            {automationStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        ),
      },
      {
        accessorKey: 'automationNotes',
        header: 'Automation Notes',
        cell: ({ row }) => (
          <textarea
            className="table-input notes-input"
            value={row.original.automationNotes}
            onChange={(event) =>
              updateTestCase(
                row.original.featureIndex,
                row.original.testCaseIndex,
                'automationNotes',
                event.target.value,
              )
            }
          />
        ),
      },
    ],
    [updateTestCase],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (rows.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>;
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
      feature: testCase.feature || group.feature,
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
