
export enum Tone {
  CALM = 'Calm',
  HYPE = 'Hype',
  STOIC = 'Stoic'
}

export type IntervalMinutes = 15 | 30 | 45 | 60;

export type PhraseMode = 'Random' | 'Fixed';

export interface Phrase {
  text: string;
  tone: Tone;
}

export interface NudgePreferences {
  tone: Tone;
  interval: IntervalMinutes;
  isActive: boolean;
  phraseMode: PhraseMode;
  fixedPhrase: string;
  customPhrases: Phrase[];
}
