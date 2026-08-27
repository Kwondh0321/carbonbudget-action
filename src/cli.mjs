#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { evaluateBudget, markdownSummary, measureDirectory } from './core.mjs';

const args = process.argv.slice(2);
const root = args[0];
const value = (name, fallback = null) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : fallback; };
if (!root || !value('--budget')) {
  console.error('사용법: carbonbudget <빌드-폴더> --budget budget.json [--output report.json] [--markdown summary.md]');
  process.exitCode = 2;
} else {
  try {
    const budget = JSON.parse(await readFile(value('--budget'), 'utf8'));
    const gramsPerGb = Number(budget.gramsPerGigabyteTransferred ?? 0);
    if (!Number.isFinite(gramsPerGb) || gramsPerGb < 0) throw new Error('gramsPerGigabyteTransferred must be a non-negative number');
    const result = evaluateBudget(await measureDirectory(root, gramsPerGb), budget);
    const output = value('--output');
    const markdown = value('--markdown');
    if (output) await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
    if (markdown) await writeFile(markdown, markdownSummary(result));
    console.log(markdownSummary(result));
    process.exitCode = result.passed ? 0 : 1;
  } catch (error) {
    console.error(`carbonbudget 오류: ${error.message}`);
    process.exitCode = 2;
  }
}
