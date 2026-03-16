import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzerPrompt } from '../prompts/code-quality-analyzer.prompt.js';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Analyzes source code files for security vulnerabilities, performance bottlenecks, maintainability issues, and bugs. Use this agent when you need a detailed code quality report with severity ratings and fix suggestions for a specific file.',
  model: 'inherit',
  tools: ['FileRead', 'Glob', 'Grep'],
  prompt: codeQualityAnalyzerPrompt,
};
