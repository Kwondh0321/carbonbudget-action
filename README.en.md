# CarbonBudget Action

[한국어](README.md) | English | [Changelog / 변경 기록](CHANGELOG.md)

CarbonBudget measures raw and gzip sizes for frontend files and enforces total and category budgets in CI. It estimates transfer emissions only when the budget file explicitly supplies `gramsPerGigabyteTransferred`.

## Install and run

```bash
git clone https://github.com/Kwondh0321/carbonbudget-action.git
cd carbonbudget-action
npm ci
node src/cli.mjs examples/site \
  --budget examples/carbonbudget.json \
  --output reports/carbonbudget.json \
  --markdown reports/carbonbudget.md
```

```yaml
- uses: Kwondh0321/carbonbudget-action@v0.1.0
  with:
    directory: dist
    budget: carbonbudget.json
```

Budget values must be finite, non-negative numbers. The CLI creates parent output directories and returns status 1 for budget violations or status 2 for invalid input and I/O failures.

File size is directly measured, but CO2e depends on networks, caching, devices, data centers, electricity mix, and system boundaries. Every report records the supplied g/GB factor; zero or missing values disable the estimate. The result is not a measurement of actual energy use.

## Development

```bash
npm run check
npm test
npm run smoke
```

Licensed under MIT.
