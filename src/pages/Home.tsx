import { UploadForm } from '../components/UploadForm';
import { ResultsTable } from '../components/ResultsTable';

export function Home() {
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
        <UploadForm />
      </section>

      <section className="panel results-panel" aria-label="Generated QA repository">
        <div className="section-heading">
          <h2>QA repository</h2>
        </div>
        <ResultsTable results={[]} />
      </section>
    </main>
  );
}
