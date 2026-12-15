#!/usr/bin/env node
/**
 * Ratchet check for lint and typecheck errors.
 *
 * The codebase carries existing ESLint and TypeScript errors. Instead of
 * failing every run on that debt, this script counts the current errors and
 * fails only when a count rises above the committed baseline in
 * `ci-baseline.json`. When a count drops, lower the baseline in the same
 * change (or run `node scripts/check-baseline.js all --update`) so it cannot
 * creep back up.
 *
 * Usage: node scripts/check-baseline.js <lint|typecheck|all> [--update]
 */
const {spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const baselinePath = path.join(root, 'ci-baseline.json');
const bin = name => path.join(root, 'node_modules', '.bin', name);

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) {
    throw result.error;
  }
  return result;
}

function countLintErrors() {
  const result = run(bin('eslint'), ['.', '--format', 'json']);
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch (error) {
    process.stderr.write(result.stdout + result.stderr);
    throw new Error('ESLint did not produce a JSON report.');
  }
  const count = report.reduce(
    (total, file) => total + file.errorCount + file.fatalErrorCount,
    0,
  );
  const lines = [];
  for (const file of report) {
    for (const message of file.messages) {
      if (message.severity === 2) {
        const location = `${path.relative(root, file.filePath)}:${
          message.line
        }:${message.column}`;
        lines.push(`${location} ${message.message} (${message.ruleId})`);
      }
    }
  }
  return {count, lines};
}

function countTypeErrors() {
  const result = run(bin('tsc'), ['--noEmit', '--pretty', 'false']);
  const lines = (result.stdout + result.stderr)
    .split('\n')
    .filter(line => /error TS\d+:/.test(line));
  if (lines.length === 0 && result.status !== 0) {
    process.stderr.write(result.stdout + result.stderr);
    throw new Error('tsc failed without reporting type errors.');
  }
  return {count: lines.length, lines};
}

const checks = {lint: countLintErrors, typecheck: countTypeErrors};

function main() {
  const target = process.argv[2];
  const update = process.argv.includes('--update');
  const names = target === 'all' ? Object.keys(checks) : [target];
  if (!names.every(name => checks[name])) {
    console.error(
      'Usage: node scripts/check-baseline.js <lint|typecheck|all> [--update]',
    );
    process.exit(2);
  }

  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  let failed = false;

  for (const name of names) {
    const {count, lines} = checks[name]();
    const allowed = baseline[name];
    if (update) {
      baseline[name] = count;
      console.log(`${name}: baseline set to ${count} errors`);
      continue;
    }
    if (typeof allowed !== 'number') {
      console.error(`${name}: no baseline in ci-baseline.json`);
      failed = true;
    } else if (count > allowed) {
      lines.forEach(line => console.error(line));
      console.error(
        `${name}: ${count} errors, above the baseline of ${allowed}. ` +
          'Fix the new errors listed above.',
      );
      failed = true;
    } else if (count < allowed) {
      console.log(
        `${name}: ${count} errors, below the baseline of ${allowed}. ` +
          `Lower "${name}" in ci-baseline.json to ${count}.`,
      );
    } else {
      console.log(`${name}: ${count} errors, at the baseline of ${allowed}.`);
    }
  }

  if (update) {
    fs.writeFileSync(baselinePath, JSON.stringify(baseline, null, 2) + '\n');
  }
  process.exit(failed ? 1 : 0);
}

main();
