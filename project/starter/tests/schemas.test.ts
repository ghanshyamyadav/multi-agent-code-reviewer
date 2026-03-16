import { describe, it, expect } from 'vitest';
import { ZodError } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import {
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringSuggestionSchema,
  CodeQualityResultJSONSchema,
  TestCoverageResultJSONSchema,
  RefactoringSuggestionJSONSchema,
} from '../src/types/analysis-results.js';
import { ReviewReportSchema, ReviewReportJSONSchema } from '../src/types/report-types.js';

// ---------------------------------------------------------------------------
// Helper fixtures
// ---------------------------------------------------------------------------

const validIssue = {
  line: 42,
  severity: 'high' as const,
  category: 'security' as const,
  description: 'Potential SQL injection vulnerability',
  suggestion: 'Use parameterized queries',
};

const validCodeQuality = {
  file: 'src/app.ts',
  issues: [validIssue],
  overallScore: 78,
  summary: 'A few high-priority issues detected',
};

const validUntestedPath = {
  type: 'function' as const,
  location: 'src/auth.ts:login',
  priority: 'high' as const,
  reasoning: 'Authentication logic must be thoroughly tested',
  suggestedTest: 'Test login with valid and invalid credentials',
};

const validTestCoverage = {
  file: 'src/auth.ts',
  hasTests: true,
  testFiles: ['tests/auth.test.ts'],
  untestedPaths: [validUntestedPath],
  coverageEstimate: 60,
  summary: 'Authentication paths lack coverage',
};

const validSuggestion = {
  type: 'extract-function' as const,
  location: 'src/utils.ts:processData',
  impact: 'medium' as const,
  description: 'Extract helper to reduce complexity',
  before: 'const result = data.map(x => x * 2).filter(x => x > 10);',
  after: 'const result = filterDoubled(data);',
  benefits: 'Improved readability and reusability',
};

const validRefactoring = {
  file: 'src/utils.ts',
  suggestions: [validSuggestion],
  summary: 'Minor refactoring opportunities found',
};

const validFileReview = {
  file: 'src/app.ts',
  codeQuality: { ...validCodeQuality, file: 'src/app.ts' },
  testCoverage: { ...validTestCoverage, file: 'src/app.ts' },
  refactorings: { ...validRefactoring, file: 'src/app.ts' },
};

const validReviewReport = {
  pullRequest: { owner: 'octocat', repo: 'Hello-World', number: 1 },
  fileReviews: [validFileReview],
  summary: {
    totalFiles: 1,
    overallScore: 75,
    criticalIssues: 0,
    highPriorityTests: 1,
    refactoringOpportunities: 1,
  },
  recommendations: [
    {
      priority: 'high' as const,
      category: 'Security',
      description: 'Fix SQL injection risk',
      files: ['src/app.ts'],
    },
  ],
  metadata: {
    analyzedAt: '2026-03-13T10:00:00.000Z',
    duration: 4200,
    agentVersions: { 'code-quality': '1.0.0' },
  },
};

// ---------------------------------------------------------------------------
// CodeQualityResultSchema
// ---------------------------------------------------------------------------

describe('CodeQualityResultSchema', () => {
  it('parses valid data without throwing', () => {
    expect(() => CodeQualityResultSchema.parse(validCodeQuality)).not.toThrow();
  });

  it('returns the correct shape', () => {
    const result = CodeQualityResultSchema.parse(validCodeQuality);
    expect(result.file).toBe('src/app.ts');
    expect(result.overallScore).toBe(78);
    expect(result.issues).toHaveLength(1);
  });

  it('accepts all valid severity enum values', () => {
    const severities = ['critical', 'high', 'medium', 'low', 'info'] as const;
    for (const severity of severities) {
      const data = { ...validCodeQuality, issues: [{ ...validIssue, severity }] };
      expect(() => CodeQualityResultSchema.parse(data)).not.toThrow();
    }
  });

  it('accepts all valid category enum values', () => {
    const categories = [
      'security',
      'performance',
      'maintainability',
      'style',
      'bug-risk',
      'best-practice',
    ] as const;
    for (const category of categories) {
      const data = { ...validCodeQuality, issues: [{ ...validIssue, category }] };
      expect(() => CodeQualityResultSchema.parse(data)).not.toThrow();
    }
  });

  it('accepts empty issues array', () => {
    const data = { ...validCodeQuality, issues: [] };
    expect(() => CodeQualityResultSchema.parse(data)).not.toThrow();
  });

  it('accepts boundary score of 0', () => {
    expect(() =>
      CodeQualityResultSchema.parse({ ...validCodeQuality, overallScore: 0 })
    ).not.toThrow();
  });

  it('accepts boundary score of 100', () => {
    expect(() =>
      CodeQualityResultSchema.parse({ ...validCodeQuality, overallScore: 100 })
    ).not.toThrow();
  });

  it('throws ZodError when file is missing', () => {
    const { file: _omit, ...data } = validCodeQuality;
    expect(() => CodeQualityResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when overallScore is a string', () => {
    const data = { ...validCodeQuality, overallScore: 'high' };
    expect(() => CodeQualityResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when overallScore is below 0', () => {
    expect(() =>
      CodeQualityResultSchema.parse({ ...validCodeQuality, overallScore: -1 })
    ).toThrow(ZodError);
  });

  it('throws ZodError when overallScore exceeds 100', () => {
    expect(() =>
      CodeQualityResultSchema.parse({ ...validCodeQuality, overallScore: 101 })
    ).toThrow(ZodError);
  });

  it('throws ZodError for invalid severity enum value', () => {
    const data = { ...validCodeQuality, issues: [{ ...validIssue, severity: 'extreme' }] };
    expect(() => CodeQualityResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError for invalid category enum value', () => {
    const data = { ...validCodeQuality, issues: [{ ...validIssue, category: 'other' }] };
    expect(() => CodeQualityResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when issues is not an array', () => {
    const data = { ...validCodeQuality, issues: 'none' };
    expect(() => CodeQualityResultSchema.parse(data)).toThrow(ZodError);
  });
});

// ---------------------------------------------------------------------------
// TestCoverageResultSchema
// ---------------------------------------------------------------------------

describe('TestCoverageResultSchema', () => {
  it('parses valid data without throwing', () => {
    expect(() => TestCoverageResultSchema.parse(validTestCoverage)).not.toThrow();
  });

  it('returns the correct shape', () => {
    const result = TestCoverageResultSchema.parse(validTestCoverage);
    expect(result.hasTests).toBe(true);
    expect(result.coverageEstimate).toBe(60);
    expect(result.testFiles).toHaveLength(1);
  });

  it('accepts file with no tests (hasTests: false, empty arrays)', () => {
    const data = {
      ...validTestCoverage,
      hasTests: false,
      testFiles: [],
      untestedPaths: [],
    };
    expect(() => TestCoverageResultSchema.parse(data)).not.toThrow();
  });

  it('accepts boundary coverageEstimate of 0', () => {
    expect(() =>
      TestCoverageResultSchema.parse({ ...validTestCoverage, coverageEstimate: 0 })
    ).not.toThrow();
  });

  it('accepts boundary coverageEstimate of 100', () => {
    expect(() =>
      TestCoverageResultSchema.parse({ ...validTestCoverage, coverageEstimate: 100 })
    ).not.toThrow();
  });

  it('accepts all valid untested path type values', () => {
    const types = ['function', 'class', 'branch', 'edge-case'] as const;
    for (const type of types) {
      const data = {
        ...validTestCoverage,
        untestedPaths: [{ ...validUntestedPath, type }],
      };
      expect(() => TestCoverageResultSchema.parse(data)).not.toThrow();
    }
  });

  it('accepts all valid priority values in untestedPaths', () => {
    const priorities = ['critical', 'high', 'medium', 'low'] as const;
    for (const priority of priorities) {
      const data = {
        ...validTestCoverage,
        untestedPaths: [{ ...validUntestedPath, priority }],
      };
      expect(() => TestCoverageResultSchema.parse(data)).not.toThrow();
    }
  });

  it('throws ZodError when file is missing', () => {
    const { file: _omit, ...data } = validTestCoverage;
    expect(() => TestCoverageResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when hasTests is not a boolean', () => {
    const data = { ...validTestCoverage, hasTests: 'yes' };
    expect(() => TestCoverageResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when coverageEstimate is below 0', () => {
    expect(() =>
      TestCoverageResultSchema.parse({ ...validTestCoverage, coverageEstimate: -5 })
    ).toThrow(ZodError);
  });

  it('throws ZodError when coverageEstimate exceeds 100', () => {
    expect(() =>
      TestCoverageResultSchema.parse({ ...validTestCoverage, coverageEstimate: 105 })
    ).toThrow(ZodError);
  });

  it('throws ZodError for invalid untestedPath type', () => {
    const data = {
      ...validTestCoverage,
      untestedPaths: [{ ...validUntestedPath, type: 'method' }],
    };
    expect(() => TestCoverageResultSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError for invalid untestedPath priority', () => {
    const data = {
      ...validTestCoverage,
      untestedPaths: [{ ...validUntestedPath, priority: 'urgent' }],
    };
    expect(() => TestCoverageResultSchema.parse(data)).toThrow(ZodError);
  });
});

// ---------------------------------------------------------------------------
// RefactoringSuggestionSchema
// ---------------------------------------------------------------------------

describe('RefactoringSuggestionSchema', () => {
  it('parses valid data without throwing', () => {
    expect(() => RefactoringSuggestionSchema.parse(validRefactoring)).not.toThrow();
  });

  it('returns the correct shape', () => {
    const result = RefactoringSuggestionSchema.parse(validRefactoring);
    expect(result.file).toBe('src/utils.ts');
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0].impact).toBe('medium');
  });

  it('accepts empty suggestions array', () => {
    const data = { ...validRefactoring, suggestions: [] };
    expect(() => RefactoringSuggestionSchema.parse(data)).not.toThrow();
  });

  it('accepts all valid suggestion type values', () => {
    const types = [
      'extract-function',
      'rename',
      'modernize',
      'simplify',
      'pattern-improvement',
    ] as const;
    for (const type of types) {
      const data = {
        ...validRefactoring,
        suggestions: [{ ...validSuggestion, type }],
      };
      expect(() => RefactoringSuggestionSchema.parse(data)).not.toThrow();
    }
  });

  it('accepts all valid impact values', () => {
    const impacts = ['low', 'medium', 'high'] as const;
    for (const impact of impacts) {
      const data = {
        ...validRefactoring,
        suggestions: [{ ...validSuggestion, impact }],
      };
      expect(() => RefactoringSuggestionSchema.parse(data)).not.toThrow();
    }
  });

  it('throws ZodError when file is missing', () => {
    const { file: _omit, ...data } = validRefactoring;
    expect(() => RefactoringSuggestionSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when summary is missing', () => {
    const { summary: _omit, ...data } = validRefactoring;
    expect(() => RefactoringSuggestionSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError for invalid suggestion type', () => {
    const data = {
      ...validRefactoring,
      suggestions: [{ ...validSuggestion, type: 'rewrite' }],
    };
    expect(() => RefactoringSuggestionSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError for invalid impact value', () => {
    const data = {
      ...validRefactoring,
      suggestions: [{ ...validSuggestion, impact: 'critical' }],
    };
    expect(() => RefactoringSuggestionSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when a required suggestion field is missing', () => {
    const { before: _omit, ...partialSuggestion } = validSuggestion;
    const data = { ...validRefactoring, suggestions: [partialSuggestion] };
    expect(() => RefactoringSuggestionSchema.parse(data)).toThrow(ZodError);
  });
});

// ---------------------------------------------------------------------------
// ReviewReportSchema
// ---------------------------------------------------------------------------

describe('ReviewReportSchema', () => {
  it('parses a complete valid report without throwing', () => {
    expect(() => ReviewReportSchema.parse(validReviewReport)).not.toThrow();
  });

  it('returns the correct pullRequest shape', () => {
    const result = ReviewReportSchema.parse(validReviewReport);
    expect(result.pullRequest.owner).toBe('octocat');
    expect(result.pullRequest.repo).toBe('Hello-World');
    expect(result.pullRequest.number).toBe(1);
  });

  it('accepts empty fileReviews array', () => {
    const data = { ...validReviewReport, fileReviews: [] };
    expect(() => ReviewReportSchema.parse(data)).not.toThrow();
  });

  it('accepts empty recommendations array', () => {
    const data = { ...validReviewReport, recommendations: [] };
    expect(() => ReviewReportSchema.parse(data)).not.toThrow();
  });

  it('accepts empty agentVersions record', () => {
    const data = {
      ...validReviewReport,
      metadata: { ...validReviewReport.metadata, agentVersions: {} },
    };
    expect(() => ReviewReportSchema.parse(data)).not.toThrow();
  });

  it('accepts all valid recommendation priority values', () => {
    const priorities = ['critical', 'high', 'medium', 'low'] as const;
    for (const priority of priorities) {
      const data = {
        ...validReviewReport,
        recommendations: [{ ...validReviewReport.recommendations[0], priority }],
      };
      expect(() => ReviewReportSchema.parse(data)).not.toThrow();
    }
  });

  it('accepts overallScore boundary of 0', () => {
    const data = {
      ...validReviewReport,
      summary: { ...validReviewReport.summary, overallScore: 0 },
    };
    expect(() => ReviewReportSchema.parse(data)).not.toThrow();
  });

  it('accepts overallScore boundary of 100', () => {
    const data = {
      ...validReviewReport,
      summary: { ...validReviewReport.summary, overallScore: 100 },
    };
    expect(() => ReviewReportSchema.parse(data)).not.toThrow();
  });

  it('throws ZodError when pullRequest is missing', () => {
    const { pullRequest: _omit, ...data } = validReviewReport;
    expect(() => ReviewReportSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when pullRequest.number is a string', () => {
    const data = {
      ...validReviewReport,
      pullRequest: { ...validReviewReport.pullRequest, number: '1' },
    };
    expect(() => ReviewReportSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError for invalid recommendation priority', () => {
    const data = {
      ...validReviewReport,
      recommendations: [{ ...validReviewReport.recommendations[0], priority: 'urgent' }],
    };
    expect(() => ReviewReportSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when metadata.duration is missing', () => {
    const { duration: _omit, ...metaWithoutDuration } = validReviewReport.metadata;
    const data = { ...validReviewReport, metadata: metaWithoutDuration };
    expect(() => ReviewReportSchema.parse(data)).toThrow(ZodError);
  });

  it('throws ZodError when summary is missing required fields', () => {
    const { overallScore: _omit, ...partialSummary } = validReviewReport.summary;
    const data = { ...validReviewReport, summary: partialSummary };
    expect(() => ReviewReportSchema.parse(data)).toThrow(ZodError);
  });
});

// ---------------------------------------------------------------------------
// JSON Schema Export
// ---------------------------------------------------------------------------

describe('JSON Schema Export', () => {
  it('CodeQualityResultJSONSchema is a valid JSON schema object', () => {
    expect(CodeQualityResultJSONSchema).toBeDefined();
    expect(typeof CodeQualityResultJSONSchema).toBe('object');
    expect(CodeQualityResultJSONSchema).not.toBeNull();
  });

  it('CodeQualityResultJSONSchema marks required properties', () => {
    const schema = CodeQualityResultJSONSchema as Record<string, unknown>;
    expect(Array.isArray(schema.required)).toBe(true);
    const required = schema.required as string[];
    expect(required).toContain('file');
    expect(required).toContain('issues');
    expect(required).toContain('overallScore');
    expect(required).toContain('summary');
  });

  it('TestCoverageResultJSONSchema is a valid JSON schema object', () => {
    expect(TestCoverageResultJSONSchema).toBeDefined();
    expect(typeof TestCoverageResultJSONSchema).toBe('object');
  });

  it('TestCoverageResultJSONSchema marks required properties', () => {
    const schema = TestCoverageResultJSONSchema as Record<string, unknown>;
    expect(Array.isArray(schema.required)).toBe(true);
    const required = schema.required as string[];
    expect(required).toContain('file');
    expect(required).toContain('hasTests');
    expect(required).toContain('coverageEstimate');
  });

  it('RefactoringSuggestionJSONSchema is a valid JSON schema object', () => {
    expect(RefactoringSuggestionJSONSchema).toBeDefined();
    expect(typeof RefactoringSuggestionJSONSchema).toBe('object');
  });

  it('RefactoringSuggestionJSONSchema marks required properties', () => {
    const schema = RefactoringSuggestionJSONSchema as Record<string, unknown>;
    expect(Array.isArray(schema.required)).toBe(true);
    const required = schema.required as string[];
    expect(required).toContain('file');
    expect(required).toContain('suggestions');
    expect(required).toContain('summary');
  });

  it('ReviewReportJSONSchema is a valid JSON schema object', () => {
    expect(ReviewReportJSONSchema).toBeDefined();
    expect(typeof ReviewReportJSONSchema).toBe('object');
  });

  it('ReviewReportJSONSchema marks required top-level properties', () => {
    const schema = ReviewReportJSONSchema as Record<string, unknown>;
    expect(Array.isArray(schema.required)).toBe(true);
    const required = schema.required as string[];
    expect(required).toContain('pullRequest');
    expect(required).toContain('fileReviews');
    expect(required).toContain('summary');
    expect(required).toContain('recommendations');
    expect(required).toContain('metadata');
  });

  it('zodToJsonSchema produces consistent output for CodeQualityResultSchema', () => {
    const generated = zodToJsonSchema(CodeQualityResultSchema, { $refStrategy: 'root' });
    expect(generated).toEqual(CodeQualityResultJSONSchema);
  });

  it('zodToJsonSchema produces consistent output for ReviewReportSchema', () => {
    const generated = zodToJsonSchema(ReviewReportSchema, { $refStrategy: 'root' });
    expect(generated).toEqual(ReviewReportJSONSchema);
  });
});
