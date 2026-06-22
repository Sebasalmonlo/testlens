import type { AnalysisRun, FeatureGroup, Project, Recording, TestCase, WorkspaceData } from '../types';

interface AnalyzeResponse {
  uploaded: true;
  frames: string[];
  results: FeatureGroup[];
  recording: Recording;
  analysisRun: AnalysisRun;
}

export async function getWorkspace(): Promise<WorkspaceData> {
  const response = await fetch('/api/workspace');

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function createProject(name: string, description: string): Promise<Project> {
  const response = await fetch('/api/workspace/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function saveAnalysisTestCases(analysisRunId: string, testCases: TestCase[]) {
  const response = await fetch(`/api/workspace/analysis-runs/${analysisRunId}/test-cases`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ testCases }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json() as Promise<AnalysisRun>;
}

export async function analyzeRecording(params: {
  file: File;
  description: string;
  projectId: string;
  featureName: string;
}): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append('recording', params.file);
  formData.append('description', params.description);
  formData.append('projectId', params.projectId);
  formData.append('featureName', params.featureName);

  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function downloadExport(format: 'csv' | 'markdown', results: FeatureGroup[]) {
  const response = await fetch(`/api/export/${format}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ results }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  const blob = await response.blob();
  const extension = format === 'csv' ? 'csv' : 'md';
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `testlens-export.${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

async function getErrorMessage(response: Response) {
  try {
    const payload = await response.json();
    return payload.error ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
