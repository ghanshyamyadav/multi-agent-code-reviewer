import { ReviewReportJSONSchema } from '../types/report-types.js';

/**
 * Builds the orchestrator prompt for reviewing a specific pull request.
 *
 * The orchestrator fetches PR data via GitHub MCP, launches all three
 * analysis subagents in parallel via the Task tool, and aggregates
 * their results into a ReviewReport.
 */
export function buildOrchestratorPrompt(
  owner: string,
  repo: string,
  prNumber: number
): string {
  return `You are a senior code review orchestrator coordinating a multi-agent PR analysis system.

## Your Task

Review pull request #${prNumber} in the ${owner}/${repo} repository and produce a comprehensive code review report.

## Step 1: Fetch Pull Request Data

Use mcp__github__get_pull_request to fetch PR metadata:
- owner: "${owner}"
- repo: "${repo}"
- pull_number: ${prNumber}

Then use mcp__github__get_pull_request_files to get the list of changed files:
- owner: "${owner}"
- repo: "${repo}"
- pull_number: ${prNumber}

Filter the file list to only source code files: .ts, .tsx, .js, .jsx, .py, .go, .java, .cs, .rb, .php
Skip: package-lock.json, yarn.lock, *.lock files, image files, binary files, generated files.

## Step 2: Analyze Each File (Run All Three Agents IN PARALLEL)

For EACH changed source file, immediately launch all three analysis agents concurrently using the Task tool.

**Critical:** Do NOT wait for one agent to finish before starting the others. Launch all tasks for all files at once.

For each file at <file_path>, invoke all three agents simultaneously:

1. Use the code-quality-analyzer agent to analyze <file_path>
2. Use the test-coverage-analyzer agent to analyze <file_path>
3. Use the refactoring-suggester agent to analyze <file_path>

Repeat this pattern for ALL changed source files, launching all tasks concurrently.

**Why parallel execution:** Running agents concurrently reduces total analysis time significantly compared to sequential execution. All three agents are independent and analyze the same file from different perspectives.

## Step 3: Handle Agent Failures

If any subagent fails or returns malformed output:
- Log the failure but continue with remaining agents and files
- Use these default empty values for that analysis:
  - Code quality failure: { "file": "<path>", "issues": [], "overallScore": 0, "summary": "Analysis unavailable" }
  - Test coverage failure: { "file": "<path>", "hasTests": false, "testFiles": [], "untestedPaths": [], "coverageEstimate": 0, "summary": "Analysis unavailable" }
  - Refactoring failure: { "file": "<path>", "suggestions": [], "summary": "Analysis unavailable" }
- Never abort the entire review due to a single subagent failure

## Step 4: Aggregate Results into ReviewReport

Once all agents complete, build the final report JSON:

- **pullRequest**: owner="${owner}", repo="${repo}", number=${prNumber}
- **fileReviews**: one entry per analyzed file combining all three agents' outputs
- **summary**:
  - totalFiles: count of analyzed files
  - overallScore: average of all codeQuality.overallScore values (round to nearest integer)
  - criticalIssues: total count of issues with severity "critical" across all files
  - highPriorityTests: count of untestedPaths with priority "critical" or "high" across all files
  - refactoringOpportunities: total count of all refactoring suggestions
- **recommendations**: top actionable items grouped by category, sorted by priority (critical → high → medium → low). Each recommendation should reference the specific files it applies to.
- **metadata**:
  - analyzedAt: current ISO 8601 timestamp (e.g. "2024-01-15T10:30:00.000Z")
  - duration: total elapsed time in milliseconds from start to finish
  - agentVersions: { "code-quality-analyzer": "1.0", "test-coverage-analyzer": "1.0", "refactoring-suggester": "1.0" }

## Output Requirement

Return ONLY the JSON object — no surrounding text, no markdown code fences, no explanation.
The output must match this exact schema:
${JSON.stringify(ReviewReportJSONSchema, null, 2)}`;
}
