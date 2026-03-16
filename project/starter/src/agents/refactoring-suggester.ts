import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { refactoringSuggesterPrompt } from '../prompts/refactoring-suggester.prompt.js';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Identifies structural improvements to code — extract functions, rename unclear identifiers, modernize syntax, simplify complex logic, and apply design patterns. Use this agent when you want to improve code readability and structure without changing behavior. Distinct from code quality analysis which focuses on bugs and security.',
  model: 'inherit',
  tools: ['FileRead', 'Glob', 'Grep'],
  prompt: refactoringSuggesterPrompt,
};
