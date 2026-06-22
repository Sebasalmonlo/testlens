import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { analyzeWorkflow } from '../services/aiAnalyzer.ts';
import { extractFrames } from '../services/frameExtractor.ts';
import { saveAnalysis } from '../services/store.ts';
import type { FeatureGroup, TestCase } from '../types/index.ts';

const uploadDirectory = path.resolve(process.cwd(), 'uploads');

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (_request, file, callback) => {
    const extension = path.extname(file.originalname) || '.mp4';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    callback(null, safeName);
  },
});

const upload = multer({
  storage,
  fileFilter: (_request, file, callback) => {
    if (file.mimetype === 'video/mp4' || path.extname(file.originalname) === '.mp4') {
      callback(null, true);
      return;
    }

    callback(new Error('Only MP4 uploads are supported.'));
  },
});

export const analyzeRouter = Router();

analyzeRouter.post('/', upload.single('recording'), async (request, response, next) => {
  if (!request.file) {
    response.status(400).json({ error: 'An MP4 recording is required.' });
    return;
  }

  try {
    const projectId = String(request.body.projectId || 'project-default');
    const featureName = String(request.body.featureName || 'Uncategorized Workflow');
    const description = String(request.body.description || '');
    const frames = await extractFrames(request.file.path);
    const results = await analyzeWorkflow(frames, description, { fallbackFeature: featureName });
    const testCases = results.flatMap((group) =>
      group.testCases.map((testCase) => ({
        ...testCase,
        feature: testCase.feature || group.feature || featureName,
      })),
    );
    const saved = await saveAnalysis({
      projectId,
      featureName,
      uploadedFile: request.file,
      framePaths: frames,
      notes: description,
      model: process.env.OPENAI_MODEL ?? '',
      testCases,
    });
    const savedResults = groupTestCasesByFeature(saved.analysisRun.testCases);

    response.json({
      uploaded: true,
      frames,
      results: savedResults,
      recording: saved.recording,
      analysisRun: saved.analysisRun,
    });
  } catch (error) {
    next(error);
  }
});

function groupTestCasesByFeature(testCases: TestCase[]): FeatureGroup[] {
  const groups = new Map<string, TestCase[]>();

  for (const testCase of testCases) {
    const group = groups.get(testCase.feature) ?? [];
    group.push(testCase);
    groups.set(testCase.feature, group);
  }

  return Array.from(groups.entries()).map(([feature, groupedTestCases]) => ({
    feature,
    testCases: groupedTestCases,
  }));
}
