import {
  Bot,
  ClipboardCheck,
  FolderKanban,
  Gauge,
  PlaySquare,
  Plus,
  Settings,
  UploadCloud,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ExportButtons } from '../components/ExportButtons';
import { ResultsTable } from '../components/ResultsTable';
import { UploadForm } from '../components/UploadForm';
import {
  analyzeRecording,
  createProject,
  getWorkspace,
  saveAnalysisTestCases,
} from '../services/api';
import type { AnalysisRun, FeatureGroup, Project, TestCase, WorkspaceData } from '../types';

type AppSection = 'dashboard' | 'projects' | 'upload' | 'repository' | 'automation' | 'settings';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: Gauge },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'upload', label: 'Upload / Analyze', icon: UploadCloud },
  { id: 'repository', label: 'QA Repository', icon: ClipboardCheck },
  { id: 'automation', label: 'Automation Studio', icon: PlaySquare },
  { id: 'settings', label: 'Settings', icon: Settings },
] satisfies Array<{ id: AppSection; label: string; icon: typeof Gauge }>;

export function Home() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [featureName, setFeatureName] = useState('Core Workflow');
  const [currentResults, setCurrentResults] = useState<FeatureGroup[]>([]);
  const [currentAnalysisRunId, setCurrentAnalysisRunId] = useState('');
  const [selectedRepositoryRunId, setSelectedRepositoryRunId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    void refreshWorkspace();
  }, []);

  const selectedProject = workspace?.projects.find((project) => project.id === selectedProjectId);
  const selectedProjectRuns = useMemo(
    () => workspace?.analysisRuns.filter((run) => run.projectId === selectedProjectId) ?? [],
    [workspace, selectedProjectId],
  );
  const selectedRepositoryRun =
    selectedProjectRuns.find((run) => run.id === selectedRepositoryRunId) ?? selectedProjectRuns[0];
  const repositoryResults = useMemo(
    () => groupTestCasesByFeature(selectedRepositoryRun?.testCases ?? []),
    [selectedRepositoryRun],
  );
  const selectedProjectResults = useMemo(
    () => groupTestCasesByFeature(selectedProjectRuns.flatMap((run) => run.testCases)),
    [selectedProjectRuns],
  );
  const stats = useMemo(() => getWorkspaceStats(workspace), [workspace]);

  async function refreshWorkspace() {
    try {
      const nextWorkspace = await getWorkspace();
      setWorkspace(nextWorkspace);
      setSelectedProjectId((currentProjectId) => currentProjectId || nextWorkspace.projects[0]?.id || '');
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Workspace failed to load.');
    }
  }

  async function handleCreateProject() {
    if (!projectName.trim()) {
      return;
    }

    try {
      const project = await createProject(projectName.trim(), projectDescription.trim());
      setProjectName('');
      setProjectDescription('');
      setSelectedProjectId(project.id);
      setActiveSection('upload');
      await refreshWorkspace();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Project could not be created.');
    }
  }

  async function handleAnalyze(file: File, description: string) {
    if (!selectedProjectId) {
      setError('Create or select a project before analyzing a recording.');
      return;
    }

    setError('');
    setStatus('Extracting frames and analyzing workflow...');
    setIsAnalyzing(true);

    try {
      const response = await analyzeRecording({
        file,
        description,
        projectId: selectedProjectId,
        featureName,
      });
      setCurrentResults(response.results);
      setCurrentAnalysisRunId(response.analysisRun.id);
      setSelectedRepositoryRunId(response.analysisRun.id);
      setStatus(`Saved ${countTestCases(response.results)} test cases from ${response.frames.length} frame(s).`);
      await refreshWorkspace();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Analysis failed.');
      setStatus('');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleCurrentResultsChange(nextResults: FeatureGroup[]) {
    setCurrentResults(nextResults);

    if (!currentAnalysisRunId) {
      return;
    }

    await persistRunEdits(currentAnalysisRunId, flattenFeatureGroups(nextResults));
  }

  async function handleRepositoryResultsChange(nextResults: FeatureGroup[]) {
    if (!selectedRepositoryRun) {
      return;
    }

    await persistRunEdits(selectedRepositoryRun.id, flattenFeatureGroups(nextResults));
  }

  async function persistRunEdits(analysisRunId: string, testCases: TestCase[]) {
    try {
      await saveAnalysisTestCases(analysisRunId, testCases);
      await refreshWorkspace();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Edits could not be saved.');
    }
  }

  if (!workspace) {
    return (
      <main className="loading-screen">
        <Bot size={28} />
        <span>Loading TestLens workspace...</span>
        {error ? <p className="error-message">{error}</p> : null}
      </main>
    );
  }

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">TL</div>
          <div>
            <strong>TestLens</strong>
            <span>QA workbench</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Workspace navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={activeSection === item.id ? 'nav-item active' : 'nav-item'}
                type="button"
                onClick={() => setActiveSection(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="workspace-main">
        <header className="topbar">
          <div>
            <p className="eyebrow">Local-first QA bridge</p>
            <h1>{getSectionTitle(activeSection)}</h1>
          </div>
          <label className="project-switcher">
            <span>Project</span>
            <select value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)}>
              {workspace.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
        </header>

        {error ? <p className="error-message">{error}</p> : null}

        {activeSection === 'dashboard' ? (
          <Dashboard stats={stats} runs={selectedProjectRuns} project={selectedProject} />
        ) : null}

        {activeSection === 'projects' ? (
          <ProjectsView
            projects={workspace.projects}
            selectedProjectId={selectedProjectId}
            projectName={projectName}
            projectDescription={projectDescription}
            onSelectProject={setSelectedProjectId}
            onProjectNameChange={setProjectName}
            onProjectDescriptionChange={setProjectDescription}
            onCreateProject={handleCreateProject}
          />
        ) : null}

        {activeSection === 'upload' ? (
          <UploadAnalyzeView
            projects={workspace.projects}
            selectedProjectId={selectedProjectId}
            featureName={featureName}
            currentResults={currentResults}
            status={status}
            isAnalyzing={isAnalyzing}
            onProjectChange={setSelectedProjectId}
            onFeatureNameChange={setFeatureName}
            onAnalyze={handleAnalyze}
            onResultsChange={handleCurrentResultsChange}
            onError={setError}
          />
        ) : null}

        {activeSection === 'repository' ? (
          <RepositoryView
            project={selectedProject}
            runs={selectedProjectRuns}
            selectedRun={selectedRepositoryRun}
            results={repositoryResults}
            allProjectResults={selectedProjectResults}
            onSelectRun={setSelectedRepositoryRunId}
            onResultsChange={handleRepositoryResultsChange}
            onError={setError}
          />
        ) : null}

        {activeSection === 'automation' ? (
          <AutomationStudio project={selectedProject} results={selectedProjectResults} />
        ) : null}

        {activeSection === 'settings' ? <SettingsView workspace={workspace} /> : null}
      </main>
    </div>
  );
}

function Dashboard({
  stats,
  runs,
  project,
}: {
  stats: ReturnType<typeof getWorkspaceStats>;
  runs: AnalysisRun[];
  project?: Project;
}) {
  return (
    <section className="view-stack">
      <div className="metric-grid">
        <Metric label="Projects" value={stats.projects} />
        <Metric label="Recordings" value={stats.recordings} />
        <Metric label="Manual test cases" value={stats.testCases} />
        <Metric label="Automation candidates" value={stats.automationCandidates} />
      </div>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>{project?.name ?? 'Workspace'} activity</h2>
            <p>Recent analysis runs and saved QA coverage.</p>
          </div>
        </div>
        <div className="run-list">
          {runs.slice(0, 5).map((run) => (
            <article className="run-item" key={run.id}>
              <div>
                <strong>{run.featureName}</strong>
                <span>{new Date(run.createdAt).toLocaleString()}</span>
              </div>
              <span>{run.testCases.length} cases</span>
            </article>
          ))}
          {runs.length === 0 ? <p className="empty-state">No analysis runs for this project yet.</p> : null}
        </div>
      </section>
    </section>
  );
}

function ProjectsView(props: {
  projects: Project[];
  selectedProjectId: string;
  projectName: string;
  projectDescription: string;
  onSelectProject: (projectId: string) => void;
  onProjectNameChange: (name: string) => void;
  onProjectDescriptionChange: (description: string) => void;
  onCreateProject: () => void;
}) {
  return (
    <section className="projects-layout">
      <div className="panel project-list">
        <div className="section-heading">
          <div>
            <h2>Projects</h2>
            <p>Use projects to separate QA repositories for each app or product area.</p>
          </div>
        </div>
        {props.projects.map((project) => (
          <button
            key={project.id}
            className={project.id === props.selectedProjectId ? 'project-row selected' : 'project-row'}
            type="button"
            onClick={() => props.onSelectProject(project.id)}
          >
            <strong>{project.name}</strong>
            <span>{project.description || 'No description yet'}</span>
          </button>
        ))}
      </div>

      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>New project</h2>
            <p>Create a local workspace for another product or application.</p>
          </div>
        </div>
        <div className="form-stack">
          <label className="field">
            <span>Name</span>
            <input value={props.projectName} onChange={(event) => props.onProjectNameChange(event.target.value)} />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              value={props.projectDescription}
              onChange={(event) => props.onProjectDescriptionChange(event.target.value)}
              rows={4}
            />
          </label>
          <button className="primary-action" type="button" onClick={props.onCreateProject}>
            <Plus size={18} />
            Create project
          </button>
        </div>
      </div>
    </section>
  );
}

function UploadAnalyzeView(props: {
  projects: Project[];
  selectedProjectId: string;
  featureName: string;
  currentResults: FeatureGroup[];
  status: string;
  isAnalyzing: boolean;
  onProjectChange: (projectId: string) => void;
  onFeatureNameChange: (featureName: string) => void;
  onAnalyze: (file: File, description: string) => void;
  onResultsChange: (results: FeatureGroup[]) => void;
  onError: (message: string) => void;
}) {
  return (
    <section className="view-stack">
      <div className="split-workspace">
        <div className="panel">
          <div className="section-heading">
            <div>
              <h2>Recording intake</h2>
              <p>Preview the workflow, choose the project and feature, then analyze.</p>
            </div>
          </div>
          <UploadForm
            projects={props.projects}
            selectedProjectId={props.selectedProjectId}
            featureName={props.featureName}
            onProjectChange={props.onProjectChange}
            onFeatureNameChange={props.onFeatureNameChange}
            onSubmit={props.onAnalyze}
            isLoading={props.isAnalyzing}
          />
          {props.status ? <p className="status-message">{props.status}</p> : null}
        </div>

        <div className="panel">
          <div className="section-heading">
            <div>
              <h2>Generated test cases</h2>
              <p>Review, refine, and save the manual repository output.</p>
            </div>
            <ExportButtons results={props.currentResults} disabled={props.currentResults.length === 0} onError={props.onError} />
          </div>
          <ResultsTable
            results={props.currentResults}
            onResultsChange={props.onResultsChange}
            emptyMessage="Analyze a recording to populate this table."
          />
        </div>
      </div>
    </section>
  );
}

function RepositoryView(props: {
  project?: Project;
  runs: AnalysisRun[];
  selectedRun?: AnalysisRun;
  results: FeatureGroup[];
  allProjectResults: FeatureGroup[];
  onSelectRun: (runId: string) => void;
  onResultsChange: (results: FeatureGroup[]) => void;
  onError: (message: string) => void;
}) {
  return (
    <section className="view-stack">
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>{props.project?.name ?? 'Project'} repository</h2>
            <p>Saved manual test cases grouped by feature and source analysis run.</p>
          </div>
          <ExportButtons
            results={props.allProjectResults}
            disabled={props.allProjectResults.length === 0}
            onError={props.onError}
          />
        </div>

        <div className="repository-layout">
          <aside className="run-selector">
            {props.runs.map((run) => (
              <button
                key={run.id}
                className={props.selectedRun?.id === run.id ? 'run-tab active' : 'run-tab'}
                type="button"
                onClick={() => props.onSelectRun(run.id)}
              >
                <strong>{run.featureName}</strong>
                <span>{run.testCases.length} cases</span>
              </button>
            ))}
            {props.runs.length === 0 ? <p className="empty-state">No saved test runs yet.</p> : null}
          </aside>

          <ResultsTable
            results={props.results}
            onResultsChange={props.onResultsChange}
            emptyMessage="Select or create an analysis run to review saved cases."
          />
        </div>
      </div>
    </section>
  );
}

function AutomationStudio({ project, results }: { project?: Project; results: FeatureGroup[] }) {
  const cases = flattenFeatureGroups(results);
  const ready = cases.filter((testCase) => testCase.automationStatus === 'Ready for Automation').length;
  const candidates = cases.filter((testCase) => testCase.automationStatus === 'Candidate').length;

  return (
    <section className="view-stack">
      <div className="metric-grid">
        <Metric label="Ready" value={ready} />
        <Metric label="Candidates" value={candidates} />
        <Metric label="Manual only" value={cases.filter((testCase) => testCase.automationStatus === 'Manual Only').length} />
        <Metric label="Total cases" value={cases.length} />
      </div>
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>Automation readiness</h2>
            <p>
              {project?.name ?? 'This project'} is prepared for feature-by-feature Playwright suite planning once
              manual cases are stable.
            </p>
          </div>
        </div>
        <div className="automation-grid">
          {results.map((group) => (
            <article className="automation-card" key={group.feature}>
              <strong>{group.feature}</strong>
              <span>{group.testCases.length} saved test cases</span>
              <p>
                Review selectors, required test data, authentication state, and environment base URL before generating
                `.spec.ts` files.
              </p>
            </article>
          ))}
          {results.length === 0 ? <p className="empty-state">Saved manual cases will appear here for readiness review.</p> : null}
        </div>
      </div>
    </section>
  );
}

function SettingsView({ workspace }: { workspace: WorkspaceData }) {
  return (
    <section className="view-stack">
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>AI provider</h2>
            <p>TestLens currently reads OpenAI-compatible provider settings from local environment variables.</p>
          </div>
        </div>
        <div className="settings-grid">
          <Setting label="OPENAI_BASE_URL" value={workspace.aiProvider.baseUrlPreview || 'Not configured'} />
          <Setting label="OPENAI_MODEL" value={workspace.aiProvider.model || 'Not configured'} />
          <Setting label="OPENAI_API_KEY" value={workspace.aiProvider.apiKeyConfigured ? 'Configured' : 'Not configured'} />
        </div>
      </div>
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>Integrations foundation</h2>
            <p>Future provider and Playwright settings can attach here without changing the repository model.</p>
          </div>
        </div>
        <div className="integration-list">
          <Setting label="Provider mode" value="OpenAI-compatible API" />
          <Setting label="Storage" value="Local JSON workspace" />
          <Setting label="Automation target" value="Playwright TypeScript suites" />
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Setting({ label, value }: { label: string; value: string }) {
  return (
    <div className="setting-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getSectionTitle(section: AppSection) {
  const item = navigation.find((navItem) => navItem.id === section);
  return item?.label ?? 'Dashboard';
}

function getWorkspaceStats(workspace: WorkspaceData | null) {
  const testCases = workspace?.analysisRuns.flatMap((run) => run.testCases) ?? [];

  return {
    projects: workspace?.projects.length ?? 0,
    recordings: workspace?.recordings.length ?? 0,
    testCases: testCases.length,
    automationCandidates: testCases.filter(
      (testCase) =>
        testCase.automationStatus === 'Candidate' || testCase.automationStatus === 'Ready for Automation',
    ).length,
  };
}

function groupTestCasesByFeature(testCases: TestCase[]): FeatureGroup[] {
  const groups = new Map<string, TestCase[]>();

  for (const testCase of testCases) {
    const feature = testCase.feature || 'Uncategorized';
    const group = groups.get(feature) ?? [];
    group.push(testCase);
    groups.set(feature, group);
  }

  return Array.from(groups.entries()).map(([feature, groupedTestCases]) => ({
    feature,
    testCases: groupedTestCases,
  }));
}

function flattenFeatureGroups(results: FeatureGroup[]): TestCase[] {
  return results.flatMap((group) =>
    group.testCases.map((testCase) => ({
      ...testCase,
      feature: testCase.feature || group.feature,
    })),
  );
}

function countTestCases(results: FeatureGroup[]) {
  return results.reduce((total, group) => total + group.testCases.length, 0);
}
