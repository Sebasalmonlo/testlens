export type TestCaseCategory = 'Functional' | 'Negative' | 'Validation' | 'Regression' | 'Accessibility';
export type TestCasePriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type AutomationStatus = 'Manual Only' | 'Candidate' | 'Needs Review' | 'Ready for Automation' | 'Automated';

export interface TestCase {
  id: string;
  title: string;
  feature: string;
  category: string;
  priority: TestCasePriority;
  preconditions: string[];
  steps: string[];
  expectedResult: string;
  testData: string;
  userRole: string;
  sourceRecordingId: string;
  automationStatus: AutomationStatus;
  automationNotes: string;
}

export interface FeatureGroup {
  feature: string;
  testCases: TestCase[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Recording {
  id: string;
  projectId: string;
  filename: string;
  originalName: string;
  path: string;
  framePaths: string[];
  notes: string;
  createdAt: string;
}

export interface AnalysisRun {
  id: string;
  projectId: string;
  recordingId: string;
  featureName: string;
  model: string;
  status: 'Completed' | 'Failed';
  createdAt: string;
  testCases: TestCase[];
}

export interface AiProviderConfig {
  baseUrlConfigured: boolean;
  modelConfigured: boolean;
  apiKeyConfigured: boolean;
  baseUrlPreview: string;
  model: string;
}

export interface AutomationProfile {
  id: string;
  projectId: string;
  framework: 'Playwright';
  language: 'TypeScript';
  baseUrl: string;
  createdAt: string;
}

export interface PlaywrightSuite {
  id: string;
  projectId: string;
  featureName: string;
  status: 'Draft' | 'Ready' | 'Generated';
  testCaseIds: string[];
  createdAt: string;
}

export interface GeneratedFile {
  id: string;
  suiteId: string;
  path: string;
  kind: 'spec' | 'config' | 'ci';
  createdAt: string;
}

export interface WorkspaceData {
  projects: Project[];
  recordings: Recording[];
  analysisRuns: AnalysisRun[];
  automationProfiles: AutomationProfile[];
  playwrightSuites: PlaywrightSuite[];
  generatedFiles: GeneratedFile[];
}
