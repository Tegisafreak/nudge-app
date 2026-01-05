
import { Tone, IntervalMinutes } from './types';

export const INTERVALS: IntervalMinutes[] = [15, 30, 45, 60];

export const HARD_FALLBACK_PHRASE = "keep moving.";

export const TONE_DESCRIPTIONS = {
  [Tone.CALM]: 'Grounding, reassurance, and slowing down.',
  [Tone.HYPE]: 'Short confidence boosts and momentum cues.',
  [Tone.STOIC]: 'Restraint, discipline, and quiet resolve.',
};

export const INITIAL_PHRASES = {
  [Tone.CALM]: [
    'breathe. it\'s cool.',
    'it\'s just today.',
    'slow is smooth.',
    'one step at a time.',
    'it doesn\'t all have to happen now.',
    'find the floor under your feet.',
    'you are doing enough.'
  ],
  [Tone.HYPE]: [
    'let\'s go.',
    'lock in.',
    'we move.',
    'keep moving.',
    'we can still win.',
    'momentum is built.',
    'stay on it.',
    'eyes up.'
  ],
  [Tone.STOIC]: [
    'control the controllable.',
    'do the work.',
    'stay level.',
    'it is what it is.',
    'discipline is freedom.',
    'don\'t complain, just act.',
    'be the rock.'
  ]
};
