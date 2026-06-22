import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AnalysisRun,
  Project,
  Recording,
  TestCase,
  WorkspaceData,
} from '../types/index.ts';

const workspacePath = path.resolve(process.cwd(), 'generated', 'workspace.json');

const defaultProject: Project = {
  id: 'project-default',
  name: 'Default Workspace',
  description: 'Local QA workspace for generated manual test cases.',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export async function readWorkspace(): Promise<WorkspaceData> {
  await ensureWorkspaceFile();
  const raw = await fs.readFile(workspacePath, 'utf8');
  return JSON.parse(raw) as WorkspaceData;
}

export async function createProject(name: string, description = ''): Promise<Project> {
  const workspace = await readWorkspace();
  const now = new Date().toISOString();
  const project: Project = {
    id: createId('project'),
    name,
    description,
    createdAt: now,
    updatedAt: now,
  };

  workspace.projects.push(project);
  await writeWorkspace(workspace);

  return project;
}

export async function saveAnalysis(params: {
  projectId: string;
  featureName: string;
  uploadedFile: Express.Multer.File;
  framePaths: string[];
  notes: string;
  model: string;
  testCases: TestCase[];
}): Promise<{ recording: Recording; analysisRun: AnalysisRun }> {
  const workspace = await readWorkspace();
  const now = new Date().toISOString();
  const recording: Recording = {
    id: createId('recording'),
    projectId: params.projectId,
    filename: params.uploadedFile.filename,
    originalName: params.uploadedFile.originalname,
    path: params.uploadedFile.path,
    framePaths: params.framePaths,
    notes: params.notes,
    createdAt: now,
  };

  const analysisRun: AnalysisRun = {
    id: createId('analysis'),
    projectId: params.projectId,
    recordingId: recording.id,
    featureName: params.featureName,
    model: params.model,
    status: 'Completed',
    createdAt: now,
    testCases: params.testCases.map((testCase) => ({
      ...testCase,
      feature: testCase.feature || params.featureName,
      sourceRecordingId: recording.id,
    })),
  };

  workspace.recordings.push(recording);
  workspace.analysisRuns.push(analysisRun);
  await writeWorkspace(workspace);

  return { recording, analysisRun };
}

export async function replaceAnalysisTestCases(analysisRunId: string, testCases: TestCase[]) {
  const workspace = await readWorkspace();
  const nextWorkspace: WorkspaceData = {
    ...workspace,
    analysisRuns: workspace.analysisRuns.map((run) =>
      run.id === analysisRunId ? { ...run, testCases } : run,
    ),
  };

  await writeWorkspace(nextWorkspace);
  return nextWorkspace.analysisRuns.find((run) => run.id === analysisRunId);
}

async function ensureWorkspaceFile() {
  await fs.mkdir(path.dirname(workspacePath), { recursive: true });

  try {
    await fs.access(workspacePath);
  } catch {
    await writeWorkspace({
      projects: [defaultProject],
      recordings: [],
      analysisRuns: [],
      automationProfiles: [],
      playwrightSuites: [],
      generatedFiles: [],
    });
  }
}

async function writeWorkspace(workspace: WorkspaceData) {
  await fs.writeFile(workspacePath, `${JSON.stringify(workspace, null, 2)}\n`, 'utf8');
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}`;
}
