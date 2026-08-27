#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { evaluateBudget, markdownSummary, measureDirectory } from './core.mjs';

const args = process.argv.slice(2);
const root = args[0];
const packageMetadata = createRequire(import.meta.url)('../package.json');
const value = (name, fallback = null) => {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  const result = args[index + 1];
  if (!result || result.startsWith('--')) throw new Error(`${name} 옵션에 값이 필요합니다.`);
  return result;
};
if (root === '--version' || root === '-v') {
  console.log(`carbonbudget ${packageMetadata.version}`);
} else if (!root || !args.includes('--budget')) {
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
    if (output) {
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
    }
    if (markdown) {
      await mkdir(dirname(markdown), { recursive: true });
      await writeFile(markdown, markdownSummary(result));
    }
    console.log(markdownSummary(result));
    process.exitCode = result.passed ? 0 : 1;
  } catch (error) {
    console.error(`carbonbudget 오류: ${error.message}`);
    process.exitCode = 2;
  }
}
