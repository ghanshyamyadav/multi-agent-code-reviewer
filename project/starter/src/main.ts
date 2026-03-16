import { config } from 'dotenv';
config({ override: true });

import path from 'path';
import fs from 'fs';
import { Orchestrator } from './orchestrator.js';
import { ReportGenerator } from './utils/report-generator.js';

// Validate CLI arguments
const args = process.argv.slice(2);
const [owner, repo, prNumberStr] = args;

if (!owner || !repo || !prNumberStr) {
  console.error('Error: Missing required arguments.');
  console.error('Usage: npm run dev -- <owner> <repo> <prNumber>');
  console.error('Example: npm run dev -- octocat Hello-World 1');
  process.exit(1);
}

const prNumber = parseInt(prNumberStr, 10);
if (isNaN(prNumber) || prNumber <= 0 || String(prNumber) !== prNumberStr.trim()) {
  console.error(`Error: prNumber must be a valid positive integer, got: "${prNumberStr}"`);
  process.exit(1);
}

// Validate authentication
const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
const hasAWSCredentials = !!(
  process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
);

if (!hasAnthropicKey && !hasAWSCredentials) {
  console.error('Error: No authentication method configured.');
  console.error('Please set one of the following:');
  console.error('  - ANTHROPIC_API_KEY for direct Anthropic API access');
  console.error('  - AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY for AWS Bedrock access');
  process.exit(1);
}

if (hasAWSCredentials && !process.env.AWS_REGION) {
  console.error('Error: AWS_REGION must be set when using AWS credentials.');
  console.error('Example: export AWS_REGION=us-east-1');
  process.exit(1);
}

if (hasAnthropicKey) {
  console.log('Authentication: Using Anthropic API key');
} else {
  console.log(`Authentication: Using AWS Bedrock (region: ${process.env.AWS_REGION})`);
}

// Validate model
if (!process.env.ANTHROPIC_MODEL) {
  console.error('Error: ANTHROPIC_MODEL environment variable is not set.');
  console.error('For Anthropic API:  ANTHROPIC_MODEL=claude-sonnet-4-6');
  console.error('For AWS Bedrock:    ANTHROPIC_MODEL=anthropic.claude-sonnet-4-6-20251101-v1:0');
  process.exit(1);
}

console.log(`Model: ${process.env.ANTHROPIC_MODEL}`);

// Run the review
try {
  const orchestrator = new Orchestrator();
  console.log(`\nReviewing PR #${prNumber} in ${owner}/${repo}...`);

  const report = await orchestrator.reviewPullRequest(owner, repo, prNumber);

  // Generate reports
  const reportGenerator = new ReportGenerator();
  const reportsDir = path.join(process.cwd(), 'reports');

  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const baseName = `${owner}_${repo}_${prNumber}`;

  const mdPath = path.join(reportsDir, `${baseName}.md`);
  const htmlPath = path.join(reportsDir, `${baseName}.html`);
  const jsonPath = path.join(reportsDir, `${baseName}.json`);

  fs.writeFileSync(mdPath, reportGenerator.generateMarkdownReport(report));
  console.log(`Markdown report saved: ${mdPath}`);

  fs.writeFileSync(htmlPath, reportGenerator.generateHTMLReport(report));
  console.log(`HTML report saved: ${htmlPath}`);

  fs.writeFileSync(jsonPath, reportGenerator.generateJSONReport(report));
  console.log(`JSON report saved: ${jsonPath}`);

  console.log('\nReview complete!');
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nError during review: ${message}`);
  process.exit(1);
}
