export type Orientation = 'landscape' | 'portrait';

export type DeckForm = 'executive' | 'story' | 'minimal' | 'sales';

export interface DeckRequest {
  topic: string;
  audience: string;
  objective: string;
  orientation: Orientation;
  form: DeckForm;
  composition: string;
}

export interface SlideDraft {
  id: number;
  label: string;
  title: string;
  subtitle: string;
  bullets: string[];
  visualHint: string;
  speakerNote: string;
}

export interface ThemePreset {
  name: string;
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  muted: string;
}
