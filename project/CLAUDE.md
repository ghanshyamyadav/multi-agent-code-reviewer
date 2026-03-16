# Multi-Agent Code Review System — DevFlow Project

## What This Project Is

A production-ready multi-agent PR review system using the **Claude Agent SDK**.
An orchestrator spawns three specialized subagents (Code Quality, Test Coverage, Refactoring),
aggregates their findings into a validated `ReviewReport` (Zod schema), and outputs reports
in JSON, Markdown, and HTML formats.

## Tech Stack

- **Runtime**: Node.js + TypeScript (strict mode)
- **AI**: Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) — `query()` method for orchestration
- **Validation**: Zod + `zod-to-json-schema` for structured agent outputs
- **External tools**: MCP servers — GitHub MCP + ESLint MCP
- **Test runner**: Jest (or Vitest — check `package.json`)

## Project Structure

```
src/
  config/
    mcp.config.ts          # MCP server definitions (GitHub + ESLint)
  agents/
    code-quality-analyzer.ts
    test-coverage-analyzer.ts
    refactoring-suggester.ts
  prompts/
    orchestrator.prompt.ts
    code-quality-analyzer.prompt.ts
    test-coverage-analyzer.prompt.ts
    refactoring-suggester.prompt.ts
  orchestrator.ts          # Main orchestration logic using query()
  main.ts                  # CLI entry point
  utils/
    error-handler.ts       # withRetry, withTimeout, ReviewError, ErrorCodes
    rate-limiter.ts        # Token bucket, sliding window, acquire/waitForSlot
tests/
  *.test.ts                # Schema, edge case, integration tests
reports/                   # Output: 9 files (3 PRs × 3 formats)
```

## Key Patterns to Follow

### Agent Definition
```ts
const agent: AgentDefinition = {
  name: 'code-quality-analyzer',
  description: '...',
  model: 'inherit',          // always inherit from orchestrator
  tools: [...],              // only tools needed for this agent's role
  prompt: codeQualityPrompt,
};
```

### Orchestrator uses `query()` with:
- MCP servers passed in config (GitHub + ESLint)
- `Task` tool to spawn subagents
- `outputFormat` using `zod-to-json-schema(ReviewReportSchema)`
- Graceful handling of subagent failures

### Structured Output Flow
`Agent output → Zod parse → ReviewReport → ReportGenerator → .json / .md / .html`

## Target PRs (airaamane/simple-todo-app)

| PR | Title | State |
|----|-------|-------|
| #1 | "add clean code fixture" | merged |
| #2 | "Add search functionality for todos" | open |
| #3 | "Add premium subscription features" | open |

Each PR needs: `report.json`, `report.md`, `report.html` → **9 files total**

## Report Quality Bar

- Specific file paths + line numbers in code quality issues
- Actual missing test suggestions (not generic placeholders)
- Refactoring suggestions with short code examples
- Overall scores calculated from aggregated findings (not hardcoded)

## Environment Variables Needed

```
ANTHROPIC_API_KEY=
GITHUB_TOKEN=
MODEL=claude-sonnet-4-6   # or as specified by the nanodegree
```

## What NOT to Do

- Don't hardcode scores or fake report data — reports must come from real agent analysis
- Don't give agents tools they don't need (keep tool lists minimal per agent)
- Don't skip Zod validation — all structured outputs must be schema-validated
- Don't ignore subagent failures — orchestrator must handle them gracefully

## Coding Conventions

- Named exports throughout
- No `any` types
- Errors surface via `ReviewError` with `ErrorCodes` enum
- Retry logic: exponential backoff + jitter via `withRetry`
- Rate limiting: token bucket, sliding window, respect `maxConcurrent`
- The final project should look like it was created by a Student.