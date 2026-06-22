import { createObjectCsvWriter } from 'csv-writer';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FeatureGroup, TestCase } from '../types/index.ts';

interface TestCaseExportRow extends TestCase {
  feature: string;
}

export async function exportCsv(results: FeatureGroup[]): Promise<string> {
  const filePath = createExportPath('csv');
  const csvWriter = createObjectCsvWriter({
    path: filePath,
    header: [
      { id: 'id', title: 'ID' },
      { id: 'feature', title: 'Feature' },
      { id: 'category', title: 'Category' },
      { id: 'priority', title: 'Priority' },
      { id: 'title', title: 'Title' },
      { id: 'preconditions', title: 'Preconditions' },
      { id: 'steps', title: 'Steps' },
      { id: 'expectedResult', title: 'Expected Result' },
      { id: 'testData', title: 'Test Data' },
      { id: 'userRole', title: 'User Role' },
      { id: 'automationStatus', title: 'Automation Status' },
      { id: 'automationNotes', title: 'Automation Notes' },
    ],
  });

  await csvWriter.writeRecords(
    flattenFeatureGroups(results).map((row) => ({
      ...row,
      preconditions: row.preconditions.join('\n'),
      steps: row.steps.join('\n'),
    })),
  );

  return filePath;
}

export async function exportMarkdown(results: FeatureGroup[]): Promise<string> {
  const filePath = createExportPath('md');
  const lines = [
    '# TestLens QA Repository',
    '',
    '| ID | Feature | Category | Priority | Title | Preconditions | Steps | Expected Result | Test Data | User Role | Automation Status | Automation Notes |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...flattenFeatureGroups(results).map(
      (row) =>
        `| ${escapeMarkdown(row.id)} | ${escapeMarkdown(row.feature)} | ${escapeMarkdown(
          row.category,
        )} | ${escapeMarkdown(row.priority)} | ${escapeMarkdown(row.title)} | ${escapeMarkdown(
          row.preconditions.join('<br>'),
        )} | ${escapeMarkdown(row.steps.join('<br>'))} | ${escapeMarkdown(row.expectedResult)} | ${escapeMarkdown(
          row.testData,
        )} | ${escapeMarkdown(row.userRole)} | ${escapeMarkdown(row.automationStatus)} | ${escapeMarkdown(
          row.automationNotes,
        )} |`,
    ),
    '',
  ];

  await fs.writeFile(filePath, lines.join('\n'), 'utf8');
  return filePath;
}

function flattenFeatureGroups(results: FeatureGroup[]): TestCaseExportRow[] {
  return results.flatMap((group) =>
    group.testCases.map((testCase) => ({
      ...testCase,
      feature: group.feature,
    })),
  );
}

function createExportPath(extension: 'csv' | 'md') {
  const exportsDirectory = path.resolve(process.cwd(), 'generated', 'exports');
  const filename = `testlens-${Date.now()}.${extension}`;

  return path.join(exportsDirectory, filename);
}

function escapeMarkdown(value: string) {
  return value.replaceAll('|', '\\|').replaceAll('\n', '<br>');
}
