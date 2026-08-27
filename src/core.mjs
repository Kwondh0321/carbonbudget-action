import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const categoryByExtension = {
  '.js': 'script', '.mjs': 'script', '.cjs': 'script', '.wasm': 'script',
  '.css': 'style',
  '.png': 'image', '.jpg': 'image', '.jpeg': 'image', '.gif': 'image', '.webp': 'image', '.avif': 'image', '.svg': 'image',
  '.woff': 'font', '.woff2': 'font', '.ttf': 'font', '.otf': 'font',
  '.html': 'document', '.htm': 'document', '.json': 'document', '.xml': 'document',
};

async function filesBelow(root) {
  const result = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(root, entry.name);
    if (entry.isDirectory()) result.push(...await filesBelow(path));
    else if (entry.isFile()) result.push(path);
  }
  return result.sort();
}

export async function measureDirectory(root, gramsPerGb = 0) {
  const files = [];
  const categories = {};
  for (const path of await filesBelow(root)) {
    const data = await readFile(path);
    const rawBytes = (await stat(path)).size;
    const gzipBytes = gzipSync(data, { level: 9 }).length;
    const category = categoryByExtension[extname(path).toLowerCase()] ?? 'other';
    files.push({ path: relative(root, path), category, rawBytes, gzipBytes });
    categories[category] ??= { files: 0, rawBytes: 0, gzipBytes: 0 };
    categories[category].files += 1;
    categories[category].rawBytes += rawBytes;
    categories[category].gzipBytes += gzipBytes;
  }
  const rawBytes = files.reduce((sum, file) => sum + file.rawBytes, 0);
  const gzipBytes = files.reduce((sum, file) => sum + file.gzipBytes, 0);
  return {
    schemaVersion: 1,
    root,
    assumptions: { gramsPerGigabyteTransferred: gramsPerGb, cacheMissVisits: 1 },
    totals: {
      files: files.length,
      rawBytes,
      gzipBytes,
      estimatedTransferGrams: Number((gzipBytes / 1_000_000_000 * gramsPerGb).toFixed(8)),
    },
    categories,
    files,
  };
}

export function evaluateBudget(report, budget) {
  if (!budget || typeof budget !== 'object' || Array.isArray(budget)) throw new TypeError('budget must be a JSON object');
  const validateLimit = (value, name) => {
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
      throw new TypeError(`${name} must be a non-negative number`);
    }
  };
  validateLimit(budget.maxRawBytes, 'maxRawBytes');
  validateLimit(budget.maxGzipBytes, 'maxGzipBytes');
  validateLimit(budget.maxEstimatedGramsPerVisit, 'maxEstimatedGramsPerVisit');
  if (budget.categories !== undefined && (!budget.categories || typeof budget.categories !== 'object' || Array.isArray(budget.categories))) {
    throw new TypeError('categories must be an object');
  }
  const violations = [];
  const compare = (actual, maximum, metric, scope = 'total') => {
    if (typeof maximum === 'number' && actual > maximum) violations.push({ scope, metric, actual, maximum, over: actual - maximum });
  };
  compare(report.totals.rawBytes, budget.maxRawBytes, 'rawBytes');
  compare(report.totals.gzipBytes, budget.maxGzipBytes, 'gzipBytes');
  compare(report.totals.estimatedTransferGrams, budget.maxEstimatedGramsPerVisit, 'estimatedTransferGrams');
  for (const [category, limits] of Object.entries(budget.categories ?? {})) {
    if (!limits || typeof limits !== 'object' || Array.isArray(limits)) throw new TypeError(`categories.${category} must be an object`);
    validateLimit(limits.maxRawBytes, `categories.${category}.maxRawBytes`);
    validateLimit(limits.maxGzipBytes, `categories.${category}.maxGzipBytes`);
    validateLimit(limits.maxFiles, `categories.${category}.maxFiles`);
    const actual = report.categories[category] ?? { rawBytes: 0, gzipBytes: 0, files: 0 };
    compare(actual.rawBytes, limits.maxRawBytes, 'rawBytes', category);
    compare(actual.gzipBytes, limits.maxGzipBytes, 'gzipBytes', category);
    compare(actual.files, limits.maxFiles, 'files', category);
  }
  return { ...report, budget, violations, passed: violations.length === 0 };
}

export function markdownSummary(result) {
  const lines = [
    '## CarbonBudget', '',
    `- 결과: **${result.passed ? '통과' : '실패'}**`,
    `- 원본 바이트: ${result.totals.rawBytes.toLocaleString()}`,
    `- Gzip 바이트: ${result.totals.gzipBytes.toLocaleString()}`,
  ];
  if (result.assumptions.gramsPerGigabyteTransferred > 0) {
    lines.push(`- 전송 배출 추정: 캐시가 없는 방문 1회당 ${result.totals.estimatedTransferGrams} g CO2e`);
    lines.push(`- 적용 가정: 전송 1GB당 ${result.assumptions.gramsPerGigabyteTransferred} g CO2e`);
  }
  lines.push('', '### 예산 초과', '');
  if (!result.violations.length) lines.push('- 없음');
  else lines.push(...result.violations.map((item) => `- ${item.scope}.${item.metric}: ${item.actual} > ${item.maximum} (+${item.over})`));
  return `${lines.join('\n')}\n`;
}
