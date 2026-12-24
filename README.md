# 구슬 룰렛 (Orb Roulette)

광고, 트래커, 외부 서버 요청 없이 동작하는 구슬 추첨 룰렛 웹 앱입니다.

- **라이브 데모 (GitHub Pages)**: https://junechol-ahn.github.io/adfree-roulette/

## 주요 기능

- **이름 입력**: 쉼표(`,`) 또는 줄바꿈으로 참가자 입력, `*개수` (예: `수박*2`), `/가중치` (예: `수박/5`), URL 쿼리 `?names=A,B,C`, 자동 저장(`localStorage`)
- **맵 4종**: 운명의 수레바퀴, 버블팝, 욕망의 항아리, 밤을 달리다 (by item4)
- **당첨 모드**: 첫번째, 마지막, 특정 순위, 여러명 범위 지정(`시작 ~ 끝`)
- **스킬 & 물리 효과**: Box2D WASM 물리 엔진, 충격파 스킬, 결승 줌인·슬로모션 연출, 폭죽 파티클, 2배속(화면 클릭/홀드), 미니맵 카메라 이동, 실시간 순위 스크롤 및 더블클릭 결과 복사
- **녹화 & 해상도**: 캔버스 자동 녹화, 렌더링 해상도(`기본` / `High` / `Ultra`) 선택
- **다국어**: 자동 / 한국어 / 日本語 / English

## 실행 방법

```bash
npm install
npm run dev
```

개발 서버가 `http://127.0.0.1:1235` 에서 실행됩니다.

## 프로덕션 빌드

```bash
npm run build
```

빌드 결과물은 `dist/` 디렉터리에 생성됩니다.

## License & Attribution

MIT License ([LICENSE](./LICENSE)).
Based on the MIT-licensed source code of Marble Roulette by lazygyu, modified to remove ads, analytics, and external service dependencies, and published under a distinct name in accordance with the upstream trademark notice.
