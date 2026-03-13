#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';

const runCommand = (command, cwd) => {
  try {
    const output = execSync(command, { cwd, encoding: 'utf-8', stdio: 'pipe' });
    return { success: true, output };
  } catch (error) {
    return { success: false, output: error.stdout || error.stderr || error.message };
  }
};

const extractLintScore = (output) => {
  const problemMatch = output.match(/(\d+)\s+problems?\s+\((\d+)\s+errors?,\s+(\d+)\s+warnings?\)/);
  if (!problemMatch) {
    return { problems: 0, errors: 0, warnings: 0, score: 10 };
  }

  const problems = parseInt(problemMatch[1]);
  const errors = parseInt(problemMatch[2]);
  const warnings = parseInt(problemMatch[3]);

  // Scoring: Start at 10, deduct 0.5 per error, 0.1 per warning
  const score = Math.max(0, 10 - (errors * 0.5) - (warnings * 0.1));

  return { problems, errors, warnings, score: score.toFixed(2) };
};

const extractCoverage = (output) => {
  const coverageMatch = output.match(/All files\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)/);
  if (!coverageMatch) {
    return null;
  }

  return {
    statements: parseFloat(coverageMatch[1]),
    branches: parseFloat(coverageMatch[2]),
    functions: parseFloat(coverageMatch[3]),
    lines: parseFloat(coverageMatch[4])
  };
};

const extractVulnerabilities = (output) => {
  const vulnMatch = output.match(/(\d+)\s+vulnerabilities?\s+\(([^)]+)\)/);
  if (!vulnMatch) {
    return { total: 0, details: 'No vulnerabilities found' };
  }

  return {
    total: parseInt(vulnMatch[1]),
    details: vulnMatch[2]
  };
};

console.log('🔍 Running Quality Checks...\n');

// Frontend checks
console.log('📦 FRONTEND CHECKS');
console.log('==================\n');

console.log('1. Running ESLint...');
const frontendLint = runCommand('npm run lint:check', './frontend');
const frontendLintScore = extractLintScore(frontendLint.output);
console.log(`   ✓ Lint Score: ${frontendLintScore.score}/10`);
console.log(`   - Problems: ${frontendLintScore.problems} (${frontendLintScore.errors} errors, ${frontendLintScore.warnings} warnings)\n`);

console.log('2. Running Security Audit...');
const frontendAudit = runCommand('npm audit --audit-level=moderate', './frontend');
const frontendVulns = extractVulnerabilities(frontendAudit.output);
console.log(`   ✓ Vulnerabilities: ${frontendVulns.total}`);
console.log(`   - Details: ${frontendVulns.details}\n`);

console.log('3. Running Tests with Coverage...');
const frontendTest = runCommand('npm run test:coverage', './frontend');
const frontendCoverage = extractCoverage(frontendTest.output);
if (frontendCoverage) {
  console.log(`   ✓ Coverage: ${frontendCoverage.lines}% lines`);
  console.log(`   - Statements: ${frontendCoverage.statements}%`);
  console.log(`   - Branches: ${frontendCoverage.branches}%`);
  console.log(`   - Functions: ${frontendCoverage.functions}%\n`);
} else {
  console.log('   ⚠ Could not extract coverage data\n');
}

// Backend checks
console.log('📦 BACKEND CHECKS');
console.log('=================\n');

console.log('1. Running ESLint...');
const backendLint = runCommand('npm run lint:check', './backend');
const backendLintScore = extractLintScore(backendLint.output);
console.log(`   ✓ Lint Score: ${backendLintScore.score}/10`);
console.log(`   - Problems: ${backendLintScore.problems} (${backendLintScore.errors} errors, ${backendLintScore.warnings} warnings)\n`);

console.log('2. Running Security Audit...');
const backendAudit = runCommand('npm audit --audit-level=moderate', './backend');
const backendVulns = extractVulnerabilities(backendAudit.output);
console.log(`   ✓ Vulnerabilities: ${backendVulns.total}`);
console.log(`   - Details: ${backendVulns.details}\n`);

console.log('3. Running Tests with Coverage...');
const backendTest = runCommand('npm run test:coverage', './backend');
const backendCoverage = extractCoverage(backendTest.output);
if (backendCoverage) {
  console.log(`   ✓ Coverage: ${backendCoverage.lines}% lines`);
  console.log(`   - Statements: ${backendCoverage.statements}%`);
  console.log(`   - Branches: ${backendCoverage.branches}%`);
  console.log(`   - Functions: ${backendCoverage.functions}%\n`);
} else {
  console.log('   ⚠ Could not extract coverage data\n');
}

// Overall summary
console.log('📊 OVERALL SUMMARY');
console.log('==================\n');

const avgLintScore = ((parseFloat(frontendLintScore.score) + parseFloat(backendLintScore.score)) / 2).toFixed(2);
const totalVulns = frontendVulns.total + backendVulns.total;

console.log(`Lint Score: ${avgLintScore}/10 ${parseFloat(avgLintScore) >= 7.5 ? '✅' : '❌'}`);
console.log(`Security: ${totalVulns} vulnerabilities ${totalVulns === 0 ? '✅' : totalVulns <= 5 ? '⚠️' : '❌'}`);

if (frontendCoverage && backendCoverage) {
  const avgCoverage = ((frontendCoverage.lines + backendCoverage.lines) / 2).toFixed(2);
  console.log(`Coverage: ${avgCoverage}% ${parseFloat(avgCoverage) >= 75 ? '✅' : '❌'}`);
}

console.log('\n✨ Quality check complete!\n');

// Generate report file
const report = {
  timestamp: new Date().toISOString(),
  frontend: {
    lint: frontendLintScore,
    vulnerabilities: frontendVulns,
    coverage: frontendCoverage
  },
  backend: {
    lint: backendLintScore,
    vulnerabilities: backendVulns,
    coverage: backendCoverage
  },
  summary: {
    avgLintScore: parseFloat(avgLintScore),
    totalVulnerabilities: totalVulns,
    avgCoverage: frontendCoverage && backendCoverage ? 
      parseFloat(((frontendCoverage.lines + backendCoverage.lines) / 2).toFixed(2)) : null
  }
};

fs.writeFileSync('quality-report.json', JSON.stringify(report, null, 2));
console.log('📄 Report saved to quality-report.json\n');
