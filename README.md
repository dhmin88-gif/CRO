# PPT 시안 제작기

주제, 발표 대상, 목표, 페이지별 구성, 시안 형태를 입력하면 페이지별 PPT 초안을 만들고 `.pptx` 파일로 다운로드할 수 있는 Vite + React 앱입니다.

## 주요 기능

- 가로형(16:9) 또는 세로형 PPT 타입 선택
- 임원 보고형, 스토리텔링형, 미니멀 제안형, 세일즈 피치형 테마 선택
- 한 줄당 한 페이지로 인식되는 구성 입력
- 페이지별 제목, 핵심 메시지, 시각화 힌트, 발표자 노트 미리보기
- 별도 서버 저장 없이 브라우저에서 PPTX 파일 생성 및 다운로드

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
3. Open the local URL printed by Vite.

## 시안 제작기 테스트 방법

### 1. 정적 검증

- TypeScript 타입 검사를 실행합니다:
  `npm run lint`
- 프로덕션 번들이 정상 생성되는지 확인합니다:
  `npm run build`
- PPTX 생성기가 필수 파일 구조를 포함한 `.pptx` Blob을 만드는지 확인합니다:
  `npm run test:pptx`

`npm run test:pptx`는 `/tmp/ppt-draft-smoke-test.pptx`에 테스트 파일을 만들고, 생성된 파일이 ZIP/PPTX 헤더로 시작하는지와 필수 엔트리(`[Content_Types].xml`, `ppt/presentation.xml`, `ppt/slides/slide1.xml`, `ppt/slides/slide2.xml` 등)가 포함되어 있는지 검증합니다.

### 2. 브라우저 수동 테스트

1. `npm run dev`로 개발 서버를 실행합니다.
2. 브라우저에서 Vite가 출력한 로컬 주소를 엽니다.
3. “만들려는 주제”에 테스트 주제를 입력합니다.
4. “가로 타입”과 “세로 타입”을 번갈아 선택해 미리보기 비율이 바뀌는지 확인합니다.
5. “형태 선택”에서 임원 보고형, 스토리텔링형, 미니멀 제안형, 세일즈 피치형을 바꿔 색상과 톤이 바뀌는지 확인합니다.
6. “페이지별 구성”에 줄을 추가하거나 삭제해 생성 페이지 수와 페이지 탭이 바뀌는지 확인합니다.
7. “PPT 파일 다운로드”를 눌러 `.pptx` 파일이 내려받아지는지 확인합니다.
8. 내려받은 파일을 PowerPoint, Keynote, LibreOffice Impress, 또는 Google Slides에서 열어 각 페이지의 제목, 본문, 시각화 힌트가 표시되는지 확인합니다.

### 3. 권장 테스트 입력 예시

```text
표지: 신규 구독 서비스 런칭 제안
시장 문제: 기존 고객이 반복 구매를 하지 않는 이유
핵심 제안: 구독형 혜택과 개인화 추천 결합
운영 구조: 가입, 결제, 리텐션 메시지 플로우
성과 지표: 전환율, 유지율, 객단가 개선 목표
다음 액션: 2주 파일럿과 예산 승인 요청
```

## Quality checks

- Type check: `npm run lint`
- Production build: `npm run build`
- PPTX smoke test: `npm run test:pptx`
