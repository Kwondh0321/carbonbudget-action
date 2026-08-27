import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evaluateBudget, markdownSummary, measureDirectory } from '../src/core.mjs';

test('measures and categorizes frontend assets', async () => {
  const root = await mkdtemp(join(tmpdir(), 'carbonbudget-'));
  await writeFile(join(root, 'app.js'), 'console.log("hello")'.repeat(20));
  await writeFile(join(root, 'style.css'), 'body { color: black; }');
  const report = await measureDirectory(root, 350);
  assert.equal(report.totals.files, 2);
  assert.equal(report.categories.script.files, 1);
  assert.ok(report.totals.gzipBytes < report.totals.rawBytes);
  assert.ok(report.totals.estimatedTransferGrams > 0);
});

test('evaluates total and category budgets', async () => {
  const report = { totals: { rawBytes: 1000, gzipBytes: 500, estimatedTransferGrams: 0 }, categories: { script: { files: 2, rawBytes: 800, gzipBytes: 400 } }, assumptions: { gramsPerGigabyteTransferred: 0 } };
  const result = evaluateBudget(report, { maxGzipBytes: 400, categories: { script: { maxFiles: 1 } } });
  assert.equal(result.passed, false);
  assert.equal(result.violations.length, 2);
  assert.match(markdownSummary(result), /실패/);
});

test('passes within budget', () => {
  const report = { totals: { rawBytes: 100, gzipBytes: 50, estimatedTransferGrams: 0 }, categories: {}, assumptions: { gramsPerGigabyteTransferred: 0 } };
  assert.equal(evaluateBudget(report, { maxGzipBytes: 60 }).passed, true);
  assert.throws(() => evaluateBudget(report, { maxGzipBytes: -1 }), /non-negative/);
  assert.throws(() => evaluateBudget(report, { categories: { script: null } }), /must be an object/);
});
