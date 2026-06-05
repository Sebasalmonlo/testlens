import type { FeatureGroup } from '../types';

interface AnalyzeResponse {
  uploaded: true;
  frames: string[];
  results: FeatureGroup[];
}

export async function analyzeRecording(file: File, description: string): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append('recording', file);
  formData.append('description', description);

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
