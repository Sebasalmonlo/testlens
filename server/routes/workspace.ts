import { Router } from 'express';
import { createProject, readWorkspace, replaceAnalysisTestCases } from '../services/store.ts';

export const workspaceRouter = Router();

workspaceRouter.get('/', async (_request, response, next) => {
  try {
    const workspace = await readWorkspace();
    response.json({
      ...workspace,
      aiProvider: {
        baseUrlConfigured: Boolean(process.env.OPENAI_BASE_URL),
        modelConfigured: Boolean(process.env.OPENAI_MODEL),
        apiKeyConfigured: Boolean(process.env.OPENAI_API_KEY),
        baseUrlPreview: maskValue(process.env.OPENAI_BASE_URL ?? ''),
        model: process.env.OPENAI_MODEL ?? '',
      },
    });
  } catch (error) {
    next(error);
  }
});

workspaceRouter.post('/projects', async (request, response, next) => {
  try {
    const name = String(request.body.name ?? '').trim();

    if (!name) {
      response.status(400).json({ error: 'Project name is required.' });
      return;
    }

    const project = await createProject(name, String(request.body.description ?? ''));
    response.status(201).json(project);
  } catch (error) {
    next(error);
  }
});

workspaceRouter.put('/analysis-runs/:id/test-cases', async (request, response, next) => {
  try {
    if (!Array.isArray(request.body.testCases)) {
      response.status(400).json({ error: 'testCases must be an array.' });
      return;
    }

    const analysisRun = await replaceAnalysisTestCases(request.params.id, request.body.testCases);

    if (!analysisRun) {
      response.status(404).json({ error: 'Analysis run not found.' });
      return;
    }

    response.json(analysisRun);
  } catch (error) {
    next(error);
  }
});

function maskValue(value: string) {
  if (!value) {
    return '';
  }

  return value.length <= 18 ? value : `${value.slice(0, 18)}...`;
}
