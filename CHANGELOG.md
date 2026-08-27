# 변경 기록 / Changelog

이 프로젝트는 [Keep a Changelog](https://keepachangelog.com/)의 구조와 [Semantic Versioning](https://semver.org/) 원칙을 따릅니다.

## [Unreleased]

### 한국어

- 문서가 참조하던 누락 예제를 실제 `examples/site` 자산으로 교체해 첫 실행이 재현됩니다.
- 운영체제에 독립적인 경로 결합을 사용하고 모든 예산 값이 유한한 0 이상의 숫자인지 검증합니다.
- CLI 누락 옵션과 중첩 출력 경로를 안전하게 처리합니다.
- GitHub Action 입력을 환경변수로 전달해 셸 명령 주입 경로를 제거했습니다.

### English

- Replaced the missing documented fixture with a committed `examples/site`, making the first run reproducible.
- Uses cross-platform path joins and validates every budget as a finite, non-negative number.
- Handles missing CLI values and nested output paths safely.
- Passes GitHub Action inputs through environment variables, removing the shell-injection boundary.

### 검증 / Validation

- 3 regression tests, Node syntax checks, documented site audit, invalid-budget and missing-value failures, `npm pack --dry-run`, and GitHub Actions.

[Unreleased]: https://github.com/Kwondh0321/carbonbudget-action/compare/v0.1.0...HEAD
