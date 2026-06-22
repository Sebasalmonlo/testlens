import axios from 'axios';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FeatureGroup, TestCase } from '../types/index.ts';

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

const analysisPrompt = `Analyze this user workflow and generate:

* Features
* Functional test cases
* Negative test cases
* Validation scenarios

Return JSON only in this exact format:
[
  {
    "feature": "Trip Creation",
    "testCases": [
      {
        "id": "TC001",
        "title": "Verify user can create trip",
        "feature": "Trip Creation",
        "category": "Functional",
        "priority": "High",
        "preconditions": ["User is logged in"],
        "steps": [],
        "expectedResult": "",
        "testData": "",
        "userRole": "Authenticated user",
        "automationStatus": "Candidate",
        "automationNotes": "Stable UI selectors should be confirmed before automation."
      }
    ]
  }
]

Use English output only.`;

export async function analyzeWorkflow(
  framePaths: string[],
  description?: string,
  options: { sourceRecordingId?: string; fallbackFeature?: string } = {},
): Promise<FeatureGroup[]> {
  const baseUrl = process.env.OPENAI_BASE_URL?.replace(/\/$/, '');
  const model = process.env.OPENAI_MODEL;

  if (!baseUrl || !model) {
    throw new Error('OPENAI_BASE_URL and OPENAI_MODEL must be configured.');
  }

  const content = [
    {
      type: 'text',
      text: description
        ? `${analysisPrompt}\n\nUser workflow notes:\n${description}`
        : analysisPrompt,
    },
    ...(await Promise.all(framePaths.map(framePathToMessageContent))),
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (process.env.OPENAI_API_KEY) {
    headers.Authorization = `Bearer ${process.env.OPENAI_API_KEY}`;
  }

  const response = await axios.post<ChatCompletionResponse>(
    `${baseUrl}/chat/completions`,
    {
      model,
      messages: [
        {
          role: 'user',
          content,
        },
      ],
      temperature: 0.1,
    },
    { headers },
  );

  const rawContent = response.data.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw new Error('AI provider returned an empty response.');
  }

  return parseAiResponse(rawContent, options);
}

export function parseAiResponse(
  rawContent: string,
  options: { sourceRecordingId?: string; fallbackFeature?: string } = {},
): FeatureGroup[] {
  const jsonText = extractJsonArray(rawContent);
  const parsed: unknown = JSON.parse(jsonText);

  if (!Array.isArray(parsed)) {
    throw new Error('AI response must be a JSON array.');
  }

  return parsed.map((featureGroup) => validateFeatureGroup(featureGroup, options));
}

async function framePathToMessageContent(framePath: string) {
  const imageBuffer = await fs.readFile(framePath);
  const extension = path.extname(framePath).toLowerCase();
  const mimeType = extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg' : 'image/png';

  return {
    type: 'image_url',
    image_url: {
      url: `data:${mimeType};base64,${imageBuffer.toString('base64')}`,
    },
  };
}

function extractJsonArray(rawContent: string): string {
  const withoutFence = rawContent
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();

  const start = withoutFence.indexOf('[');
  const end = withoutFence.lastIndexOf(']');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('AI response did not contain a JSON array.');
  }

  return withoutFence.slice(start, end + 1);
}

function validateFeatureGroup(
  value: unknown,
  options: { sourceRecordingId?: string; fallbackFeature?: string },
): FeatureGroup {
  if (!isRecord(value) || typeof value.feature !== 'string' || !Array.isArray(value.testCases)) {
    throw new Error('AI response feature groups are invalid.');
  }

  const feature = value.feature || options.fallbackFeature || 'Uncategorized';

  return {
    feature,
    testCases: value.testCases.map((testCase) => validateTestCase(testCase, feature, options)),
  };
}

function validateTestCase(
  value: unknown,
  feature: string,
  options: { sourceRecordingId?: string },
): TestCase {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    !Array.isArray(value.steps) ||
    typeof value.expectedResult !== 'string' ||
    typeof value.category !== 'string'
  ) {
    throw new Error('AI response test cases are invalid.');
  }

  return {
    id: value.id,
    title: value.title,
    feature: getString(value.feature, feature),
    steps: value.steps.map((step) => String(step)),
    expectedResult: value.expectedResult,
    category: value.category,
    priority: toPriority(value.priority),
    preconditions: toStringArray(value.preconditions),
    testData: getString(value.testData, ''),
    userRole: getString(value.userRole, 'User'),
    sourceRecordingId: getString(value.sourceRecordingId, options.sourceRecordingId ?? ''),
    automationStatus: toAutomationStatus(value.automationStatus),
    automationNotes: getString(value.automationNotes, ''),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getString(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function toStringArray(value: unknown) {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function toPriority(value: unknown): TestCase['priority'] {
  if (value === 'Low' || value === 'Medium' || value === 'High' || value === 'Critical') {
    return value;
  }

  return 'Medium';
}

function toAutomationStatus(value: unknown): TestCase['automationStatus'] {
  if (
    value === 'Manual Only' ||
    value === 'Candidate' ||
    value === 'Needs Review' ||
    value === 'Ready for Automation' ||
    value === 'Automated'
  ) {
    return value;
  }

  return 'Candidate';
}
