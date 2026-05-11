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

## Quality checks

- Type check: `npm run lint`
- Production build: `npm run build`
