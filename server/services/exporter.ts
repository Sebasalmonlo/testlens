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
      { id: 'title', title: 'Title' },
      { id: 'steps', title: 'Steps' },
      { id: 'expectedResult', title: 'Expected Result' },
    ],
  });

  await csvWriter.writeRecords(
    flattenFeatureGroups(results).map((row) => ({
      ...row,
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
    '| ID | Feature | Category | Title | Steps | Expected Result |',
    '| --- | --- | --- | --- | --- | --- |',
    ...flattenFeatureGroups(results).map(
      (row) =>
        `| ${escapeMarkdown(row.id)} | ${escapeMarkdown(row.feature)} | ${escapeMarkdown(
          row.category,
        )} | ${escapeMarkdown(row.title)} | ${escapeMarkdown(row.steps.join('<br>'))} | ${escapeMarkdown(
          row.expectedResult,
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
