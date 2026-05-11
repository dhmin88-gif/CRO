import {writeFile} from 'node:fs/promises';
import {buildPptx} from '../src/pptx';
import type {SlideDraft, ThemePreset} from '../src/types';

const outputPath = '/tmp/ppt-draft-smoke-test.pptx';

const slides: SlideDraft[] = [
  {
    id: 1,
    label: 'PAGE 01',
    title: '시안 제작기 테스트',
    subtitle: 'PPTX 생성 스모크 테스트',
    bullets: ['가로형 슬라이드 생성', '필수 PPTX 엔트리 포함', '다운로드 가능한 Blob 생성'],
    visualHint: '테스트 다이어그램 영역',
    speakerNote: '자동 생성된 PPTX 파일 구조를 검증합니다.',
  },
  {
    id: 2,
    label: 'PAGE 02',
    title: '검증 페이지',
    subtitle: '두 번째 슬라이드 포함 여부 확인',
    bullets: ['슬라이드 XML 추가', '관계 파일 생성', '프레젠테이션 XML 생성'],
    visualHint: '검증 카드 영역',
    speakerNote: '두 번째 슬라이드가 패키지에 포함되어야 합니다.',
  },
];

const theme: ThemePreset = {
  name: '스모크 테스트',
  background: '#FFFFFF',
  surface: '#F8FAFC',
  primary: '#2563EB',
  secondary: '#7C3AED',
  accent: '#F97316',
  text: '#111827',
  muted: '#64748B',
};

const requiredEntries = [
  '[Content_Types].xml',
  '_rels/.rels',
  'ppt/presentation.xml',
  'ppt/_rels/presentation.xml.rels',
  'ppt/slides/slide1.xml',
  'ppt/slides/slide2.xml',
];

const blob = buildPptx({orientation: 'landscape', slides, theme, topic: '시안 제작기 테스트'});
const buffer = Buffer.from(await blob.arrayBuffer());
const zipText = buffer.toString('utf8');

if (buffer.readUInt32LE(0) !== 0x04034b50) {
  throw new Error('생성 파일이 ZIP 로컬 파일 헤더로 시작하지 않습니다.');
}

for (const entry of requiredEntries) {
  if (!zipText.includes(entry)) {
    throw new Error(`필수 PPTX 엔트리가 누락되었습니다: ${entry}`);
  }
}

await writeFile(outputPath, buffer);

console.log(`PPTX smoke test passed: ${outputPath}`);
console.log(`Generated ${(buffer.length / 1024).toFixed(1)} KB with ${slides.length} slides.`);
