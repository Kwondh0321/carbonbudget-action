# CarbonBudget Action

한국어 | [English](README.en.md) | [변경 기록 / Changelog](CHANGELOG.md)

CarbonBudget는 프런트엔드 파일의 원본·gzip 크기를 측정하고 스크립트·스타일·이미지·폰트·문서별 예산을 CI에서 적용합니다. 전송 탄소 추정치는 예산 파일에 사용자가 직접 지정한 `gramsPerGigabyteTransferred` 값으로만 계산합니다.

## 사용

```bash
git clone https://github.com/Kwondh0321/carbonbudget-action.git
cd carbonbudget-action
npm ci
node src/cli.mjs examples/site \
  --budget examples/carbonbudget.json \
  --output carbonbudget-report.json \
  --markdown carbonbudget-summary.md
```

```yaml
- uses: Kwondh0321/carbonbudget-action@v0.1.0
  with:
    directory: dist
    budget: carbonbudget.json
```

## 가정을 명시하는 이유

파일 크기는 직접 측정할 수 있지만 CO2e는 네트워크, 캐시, 단말, 데이터센터, 전력 구성과 시스템 경계에 따라 달라집니다. 따라서 모든 보고서에 적용한 g/GB 계수를 기록하고 값이 없거나 0이면 탄소 추정을 하지 않습니다. 실제 전력 사용량을 측정했다고 주장하지 않습니다.

## 개발

```bash
npm run check
npm test
npm run smoke
```

## 라이선스

MIT
