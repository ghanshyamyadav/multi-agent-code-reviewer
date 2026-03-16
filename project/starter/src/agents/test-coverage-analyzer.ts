import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { testCoverageAnalyzerPrompt } from '../prompts/test-coverage-analyzer.prompt.js';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Evaluates test completeness for a source file by finding related test files, checking which functions and branches are covered, and suggesting specific missing test cases. Use this agent when you need to understand how well a file is tested and what tests are missing.',
  model: 'inherit',
  tools: ['FileRead', 'Glob', 'Grep'],
  prompt: testCoverageAnalyzerPrompt,
};
