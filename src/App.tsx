import {useMemo, useState} from 'react';
import {ArrowDownToLine, FileText, LayoutPanelTop, Sparkles} from 'lucide-react';
import {buildPptx, downloadPptx} from './pptx';
import type {DeckForm, DeckRequest, Orientation, SlideDraft, ThemePreset} from './types';

const themes: Record<DeckForm, ThemePreset> = {
  executive: {
    name: '임원 보고형',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    primary: '#1E3A8A',
    secondary: '#2563EB',
    accent: '#F97316',
    text: '#0F172A',
    muted: '#475569',
  },
  story: {
    name: '스토리텔링형',
    background: '#FFF7ED',
    surface: '#FFFFFF',
    primary: '#C2410C',
    secondary: '#FB923C',
    accent: '#7C2D12',
    text: '#1C1917',
    muted: '#78716C',
  },
  minimal: {
    name: '미니멀 제안형',
    background: '#F9FAFB',
    surface: '#FFFFFF',
    primary: '#111827',
    secondary: '#6B7280',
    accent: '#14B8A6',
    text: '#111827',
    muted: '#6B7280',
  },
  sales: {
    name: '세일즈 피치형',
    background: '#F5F3FF',
    surface: '#FFFFFF',
    primary: '#6D28D9',
    secondary: '#A78BFA',
    accent: '#E11D48',
    text: '#1E1B4B',
    muted: '#64748B',
  },
};

const defaultComposition = `표지: 주제와 핵심 한 줄 메시지
문제 정의: 시장/고객이 겪는 현재 상황
핵심 제안: 우리가 제안하는 해결 방향
페이지별 구성안: 기능, 혜택, 근거를 3단 구조로 정리
실행 로드맵: 우선순위와 다음 액션
마무리: 기대효과와 요청사항`;

const initialRequest: DeckRequest = {
  topic: '신규 구독 서비스 런칭 제안',
  audience: '내부 의사결정자와 마케팅 팀',
  objective: '컨셉 승인과 다음 실행 예산 확보',
  orientation: 'landscape',
  form: 'executive',
  composition: defaultComposition,
};

const formOptions: Array<{value: DeckForm; title: string; description: string}> = [
  {value: 'executive', title: '임원 보고형', description: '결론, 근거, 액션을 빠르게 확인하는 구조'},
  {value: 'story', title: '스토리텔링형', description: '문제-전환-해결의 흐름을 강조'},
  {value: 'minimal', title: '미니멀 제안형', description: '여백과 핵심 문장을 중심으로 정돈'},
  {value: 'sales', title: '세일즈 피치형', description: '후킹 메시지와 혜택을 강하게 전달'},
];

function parseComposition(composition: string) {
  return composition
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split(':');
      return {
        label: rest.length ? label.trim() : '페이지 구성',
        detail: rest.length ? rest.join(':').trim() : line,
      };
    });
}

function createSlides(request: DeckRequest): SlideDraft[] {
  const topic = request.topic.trim() || '새 프레젠테이션';
  const audience = request.audience.trim() || '핵심 타깃';
  const objective = request.objective.trim() || '명확한 의사결정';
  const parsedSections = parseComposition(request.composition || defaultComposition);
  const sections = parsedSections.length ? parsedSections : parseComposition(defaultComposition);
  const formTone = themes[request.form].name;

  return sections.map((section, index) => {
    const isCover = index === 0;
    const title = isCover ? topic : section.label;
    const subtitle = isCover
      ? `${formTone} · ${audience}를 위한 PPT 시안`
      : `${topic} 관점에서 ${section.detail}`;

    const bullets = isCover
      ? [
          `목표: ${objective}`,
          `청중: ${audience}`,
          `형태: ${formTone} / ${request.orientation === 'landscape' ? '가로형' : '세로형'}`,
        ]
      : [
          `핵심 메시지: ${section.detail}`,
          `보여줄 근거: 숫자, 고객 반응, 비교 사례 중 1~2개 배치`,
          `다음 페이지 연결: 의사결정자가 궁금해할 질문을 먼저 제시`,
        ];

    return {
      id: index + 1,
      label: `PAGE ${String(index + 1).padStart(2, '0')}`,
      title,
      subtitle,
      bullets,
      visualHint: isCover ? '키 비주얼 / 태그라인 영역' : `${section.label} 다이어그램 영역`,
      speakerNote: isCover
        ? `${topic}의 목적과 기대 결과를 20초 안에 소개합니다.`
        : `${section.label}에서는 ${section.detail}을 중심으로 1분 내 설명합니다.`,
    };
  });
}

function App() {
  const [request, setRequest] = useState<DeckRequest>(initialRequest);
  const [selectedSlide, setSelectedSlide] = useState(0);

  const slides = useMemo(() => createSlides(request), [request]);
  const theme = themes[request.form];
  const activeSlide = slides[Math.min(selectedSlide, slides.length - 1)];

  const updateRequest = <K extends keyof DeckRequest>(key: K, value: DeckRequest[K]) => {
    setRequest((current) => ({...current, [key]: value}));
    if (key === 'composition') setSelectedSlide(0);
  };

  const handleDownload = () => {
    const blob = buildPptx({orientation: request.orientation, slides, theme, topic: request.topic});
    downloadPptx(blob, request.topic);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-8 lg:px-8">
        <header className="overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-8 shadow-2xl shadow-blue-950/30">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-sm font-semibold text-blue-100">
                <Sparkles className="h-4 w-4" /> PPT 시안 제작 툴
              </div>
              <div>
                <h1 className="text-4xl font-black tracking-tight md:text-6xl">주제와 형태만 넣으면 페이지별 PPT 시안 완성</h1>
                <p className="mt-4 text-lg leading-8 text-slate-300">
                  가로/세로 타입, 발표 주제, 구성안을 입력하면 슬라이드별 메시지·배치·시각화 힌트를 자동으로 정리하고 PPTX 파일로 내려받을 수 있습니다.
                </p>
              </div>
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-500 px-6 py-4 text-base font-bold text-white shadow-lg shadow-blue-500/30 transition hover:bg-blue-400"
              type="button"
              onClick={handleDownload}
            >
              <ArrowDownToLine className="h-5 w-5" /> PPT 파일 다운로드
            </button>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
          <aside className="space-y-5 rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 shadow-xl">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <LayoutPanelTop className="h-5 w-5 text-blue-300" />
              <h2 className="text-xl font-bold">입력 구성</h2>
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-semibold text-slate-300">만들려는 주제</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none ring-blue-400/40 transition placeholder:text-slate-500 focus:ring-4"
                value={request.topic}
                onChange={(event) => updateRequest('topic', event.target.value)}
                placeholder="예: 신규 브랜드 런칭 제안"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              {(['landscape', 'portrait'] as Orientation[]).map((orientation) => (
                <button
                  key={orientation}
                  className={`rounded-2xl border p-4 text-left transition ${
                    request.orientation === orientation ? 'border-blue-300 bg-blue-400/20' : 'border-white/10 bg-slate-900 hover:bg-slate-800'
                  }`}
                  type="button"
                  onClick={() => updateRequest('orientation', orientation)}
                >
                  <span className="block text-sm font-bold">{orientation === 'landscape' ? '가로 타입' : '세로 타입'}</span>
                  <span className="mt-1 block text-xs text-slate-400">{orientation === 'landscape' ? '16:9 제안서' : '모바일/세로 보고서'}</span>
                </button>
              ))}
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-semibold text-slate-300">대상</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none ring-blue-400/40 transition placeholder:text-slate-500 focus:ring-4"
                value={request.audience}
                onChange={(event) => updateRequest('audience', event.target.value)}
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-semibold text-slate-300">발표 목표</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none ring-blue-400/40 transition placeholder:text-slate-500 focus:ring-4"
                value={request.objective}
                onChange={(event) => updateRequest('objective', event.target.value)}
              />
            </label>

            <div className="space-y-3">
              <span className="text-sm font-semibold text-slate-300">형태 선택</span>
              <div className="grid gap-3">
                {formOptions.map((option) => (
                  <button
                    key={option.value}
                    className={`rounded-2xl border p-4 text-left transition ${
                      request.form === option.value ? 'border-blue-300 bg-blue-400/20' : 'border-white/10 bg-slate-900 hover:bg-slate-800'
                    }`}
                    type="button"
                    onClick={() => updateRequest('form', option.value)}
                  >
                    <span className="block font-bold">{option.title}</span>
                    <span className="mt-1 block text-sm text-slate-400">{option.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-semibold text-slate-300">페이지별 구성</span>
              <textarea
                className="min-h-56 w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm leading-6 text-white outline-none ring-blue-400/40 transition placeholder:text-slate-500 focus:ring-4"
                value={request.composition}
                onChange={(event) => updateRequest('composition', event.target.value)}
                placeholder="페이지명: 해당 페이지에서 다룰 내용"
              />
              <span className="text-xs text-slate-500">한 줄이 한 페이지가 됩니다. “페이지명: 설명” 형식으로 입력하세요.</span>
            </label>
          </aside>

          <section className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">생성 페이지</p>
                <p className="mt-2 text-3xl font-black">{slides.length}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">문서 방향</p>
                <p className="mt-2 text-3xl font-black">{request.orientation === 'landscape' ? '가로' : '세로'}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">선택 형태</p>
                <p className="mt-2 text-2xl font-black">{theme.name}</p>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-blue-300" />
                  <h2 className="text-xl font-bold">페이지별 시안 미리보기</h2>
                </div>
                <span className="text-sm text-slate-400">{activeSlide?.label}</span>
              </div>

              <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${
                      selectedSlide === index ? 'border-blue-300 bg-blue-400/20 text-blue-100' : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    type="button"
                    onClick={() => setSelectedSlide(index)}
                  >
                    {slide.label}
                  </button>
                ))}
              </div>

              {activeSlide && (
                <div
                  className={`mx-auto overflow-hidden rounded-[1.5rem] border border-white/10 shadow-2xl ${
                    request.orientation === 'landscape' ? 'aspect-video max-w-4xl' : 'aspect-[9/16] max-h-[760px] max-w-md'
                  }`}
                  style={{background: theme.background}}
                >
                  <div className="relative h-full p-[7%]" style={{color: theme.text}}>
                    <div className="absolute inset-y-0 left-0 w-2" style={{background: theme.primary}} />
                    <div className={`grid h-full gap-6 ${request.orientation === 'landscape' ? 'md:grid-cols-[1.2fr_0.8fr]' : 'grid-rows-[1fr_auto]'}`}>
                      <div className="flex flex-col justify-between">
                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.35em]" style={{color: theme.accent}}>{activeSlide.label}</p>
                          <h3 className="mt-5 text-3xl font-black leading-tight md:text-5xl">{activeSlide.title}</h3>
                          <p className="mt-4 text-base leading-7" style={{color: theme.muted}}>{activeSlide.subtitle}</p>
                        </div>
                        <ul className="space-y-3 text-sm font-semibold leading-6 md:text-base">
                          {activeSlide.bullets.map((bullet) => <li key={bullet}>• {bullet}</li>)}
                        </ul>
                      </div>
                      <div className="flex min-h-56 items-center justify-center rounded-[1.5rem] border border-black/5 bg-white/80 p-6 text-center shadow-xl">
                        <div>
                          <div className="mx-auto mb-4 h-3 w-40 rounded-full" style={{background: theme.accent}} />
                          <div className="mx-auto mb-4 h-3 w-28 rounded-full" style={{background: theme.secondary}} />
                          <div className="mx-auto mb-8 h-3 w-36 rounded-full" style={{background: theme.primary}} />
                          <p className="text-sm font-black" style={{color: theme.muted}}>{activeSlide.visualHint}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSlide && (
                <div className="mt-5 rounded-3xl border border-white/10 bg-slate-900 p-5">
                  <p className="text-sm font-bold text-blue-200">발표자 노트</p>
                  <p className="mt-2 text-slate-300">{activeSlide.speakerNote}</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

export default App;
