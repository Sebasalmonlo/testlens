import { useState } from 'react';
import { ExportButtons } from '../components/ExportButtons';
import { UploadForm } from '../components/UploadForm';
import { ResultsTable } from '../components/ResultsTable';
import { analyzeRecording } from '../services/api';
import type { FeatureGroup } from '../types';

export function Home() {
  const [results, setResults] = useState<FeatureGroup[]>([]);
  const [error, setError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [status, setStatus] = useState('');

  async function handleAnalyze(file: File, description: string) {
    setError('');
    setStatus('Uploading and analyzing workflow...');
    setIsAnalyzing(true);

    try {
      const response = await analyzeRecording(file, description);
      setResults(response.results);
      setStatus(`Generated ${countTestCases(response.results)} test cases from ${response.frames.length} frame(s).`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Analysis failed.');
      setStatus('');
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="page-header">
        <p className="eyebrow">Local-first QA generation</p>
        <h1>TestLens</h1>
        <p>
          Upload an MP4 workflow recording and turn it into structured QA
          documentation.
        </p>
      </header>

      <section className="panel" aria-label="Upload workflow recording">
        <UploadForm onSubmit={handleAnalyze} isLoading={isAnalyzing} />
        {status ? <p className="status-message">{status}</p> : null}
      </section>

      <section className="panel results-panel" aria-label="Generated QA repository">
        <div className="section-heading">
          <h2>QA repository</h2>
          <ExportButtons results={results} disabled={results.length === 0} onError={setError} />
        </div>
        {error ? <p className="error-message">{error}</p> : null}
        <ResultsTable results={results} onResultsChange={setResults} />
      </section>
    </main>
  );
}

function countTestCases(results: FeatureGroup[]) {
  return results.reduce((total, group) => total + group.testCases.length, 0);
}
