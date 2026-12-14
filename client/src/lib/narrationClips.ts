/**
 * Generated English narration clips for Hilal (A4).
 *
 * Mirrors lib/audioClips.ts for the English voice guide: every line in
 * lib/narrationLines.ts (plus the game instructions and lesson intros)
 * is synthesised once by scripts/generate-audio.py --narration with a
 * warm neural English voice and shipped under public/audio/narration/.
 * This module resolves a displayed English line to its clip URL; lines
 * without a clip return undefined and narrate() falls back to the
 * device's text-to-speech.
 */
import { NARRATION_CLIPS, NARRATION_VERSION } from './narrationClips.generated';

/** Normalise an English line for lookup. Mirrors generate-audio.py. */
export function normalizeNarrationText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/** Clip URL for an English narration line, or undefined when none exists. */
export function narrationClipUrl(text: string): string | undefined {
  const path = NARRATION_CLIPS[normalizeNarrationText(text)];
  if (!path) return undefined;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/?$/, '/')}audio/${path}?v=${NARRATION_VERSION}`;
}
