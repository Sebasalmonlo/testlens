import { Router } from 'express';
import { exportCsv, exportMarkdown } from '../services/exporter.ts';
import type { FeatureGroup } from '../types/index.ts';

export const exportRouter = Router();

exportRouter.post('/csv', async (request, response, next) => {
  try {
    const results = getResultsFromBody(request.body);
    const filePath = await exportCsv(results);
    response.download(filePath);
  } catch (error) {
    next(error);
  }
});

exportRouter.post('/markdown', async (request, response, next) => {
  try {
    const results = getResultsFromBody(request.body);
    const filePath = await exportMarkdown(results);
    response.download(filePath);
  } catch (error) {
    next(error);
  }
});

function getResultsFromBody(body: unknown): FeatureGroup[] {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('results' in body) ||
    !Array.isArray(body.results)
  ) {
    throw new Error('Export requires results.');
  }

  return body.results as FeatureGroup[];
}
