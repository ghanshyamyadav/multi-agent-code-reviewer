import { query } from '@anthropic-ai/claude-agent-sdk';
import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import {
  codeQualityAnalyzer,
  testCoverageAnalyzer,
  refactoringSuggester
} from './agents/index.js';
import { buildOrchestratorPrompt } from './prompts/orchestrator.prompt.js';
import { ReviewReport, ReviewReportSchema, ReviewReportJSONSchema } from './types/report-types.js';
import { mcpServersConfig } from './config/mcp.config.js';
import {
  logReviewStart,
  logReviewComplete,
  logReviewError
} from './utils/logger.js';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
  model?: string;
  maxTurns?: number;
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate comprehensive reports
 */
export class CodeReviewOrchestrator {
  private model: string;
  private maxTurns: number;

  constructor(options: OrchestratorOptions = {}) {
    this.model = options.model ?? process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-6';
    this.maxTurns = options.maxTurns ?? 100;
  }

  /**
   * Review a pull request using parallel subagent analysis
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param prNumber - Pull request number
   * @returns Complete review report
   */
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const startTime = Date.now();
    logReviewStart(owner, repo, prNumber);

    const prompt = buildOrchestratorPrompt(owner, repo, prNumber);

    // Register all three subagents so the orchestrator can invoke them via Task
    const agents: Record<string, AgentDefinition> = {
      'code-quality-analyzer': codeQualityAnalyzer,
      'test-coverage-analyzer': testCoverageAnalyzer,
      'refactoring-suggester': refactoringSuggester,
    };

    // The SDK requires outputFormat to have a 'type' field wrapping the JSON schema
    const outputFormat = {
      type: 'json_schema' as const,
      schema: ReviewReportJSONSchema,
    };

    let structuredOutput: unknown = null;

    try {
      for await (const message of query({
        prompt,
        options: {
          model: this.model,
          maxTurns: this.maxTurns,
          agents,
          // Task tool is required to spawn subagents; MCP tools for GitHub PR data
          allowedTools: [
            'Task',
            'mcp__github__get_pull_request',
            'mcp__github__get_pull_request_files',
          ],
          // bypassPermissions is appropriate for automated CI/CD pipelines
          permissionMode: 'bypassPermissions',
          allowDangerouslySkipPermissions: true,
          mcpServers: mcpServersConfig,
          outputFormat,
          env: Object.fromEntries(
            Object.entries(process.env as Record<string, string>).filter(
              ([k]) => !k.startsWith('CLAUDE') && !k.startsWith('claude')
            )
          ),
        },
      })) {
        // Extract structured output from the result message
        if ('structured_output' in message && message.structured_output !== undefined) {
          structuredOutput = message.structured_output;
        } else if ('result' in message && typeof message.result === 'string') {
          // Fallback: parse the result string as JSON
          try {
            structuredOutput = JSON.parse(message.result);
          } catch {
            // Not valid JSON — keep iterating
          }
        }
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logReviewError(owner, repo, prNumber, error);
      throw error;
    }

    if (!structuredOutput) {
      const error = new Error('Orchestrator did not produce structured output');
      logReviewError(owner, repo, prNumber, error);
      throw error;
    }

    // Validate the output matches the ReviewReport Zod schema
    const parseResult = ReviewReportSchema.safeParse(structuredOutput);
    if (!parseResult.success) {
      const error = new Error(
        `ReviewReport validation failed: ${parseResult.error.message}`
      );
      logReviewError(owner, repo, prNumber, error);
      throw error;
    }

    const report = parseResult.data;
    const duration = Date.now() - startTime;

    // Inject the actual measured duration
    report.metadata.duration = duration;

    logReviewComplete(owner, repo, prNumber, report.summary.overallScore, duration);

    return report;
  }
}

// Alias for checkpoint compatibility
export { CodeReviewOrchestrator as Orchestrator };
