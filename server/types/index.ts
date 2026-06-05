export interface TestCase {
  id: string;
  title: string;
  steps: string[];
  expectedResult: string;
  category: string;
}

export interface FeatureGroup {
  feature: string;
  testCases: TestCase[];
}
