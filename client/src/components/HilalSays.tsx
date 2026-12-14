/**
 * HilalSays — speak a line in Hilal's voice when a screen appears (A4).
 *
 * Renders nothing. Drop it into a celebration or transition screen so
 * the moment is spoken, not just shown: toddlers can't read "Amazing!".
 * Goes through useNarration → narrate({ audioUrl }), so it uses the
 * generated English clip when one exists and device TTS otherwise, and
 * respects the parent's voice mute.
 *
 * `arabicAfter` optionally says an Arabic letter/word right after the
 * line (e.g. "Let's meet the next letter!" → "باء"), using the Hamed
 * clips via speakArabic, which waits for the English clip to finish.
 */
import { useEffect } from 'react';
import { useNarration } from '@/hooks/useNarration';
import { speakArabic } from '@/lib/gameEngine';
import { narrationClipUrl } from '@/lib/narrationClips';

interface HilalSaysProps {
  text: string;
  arabicAfter?: string;
}

export default function HilalSays({ text, arabicAfter }: HilalSaysProps) {
  // Short delay: transitions last only 2–3 s, so start speaking quickly.
  const delay = 150;
  const { muted } = useNarration(text, { audioUrl: narrationClipUrl(text), delay });

  useEffect(() => {
    if (!arabicAfter) return;
    // Start just after the English line so speakArabic sees it playing
    // and queues behind it; when muted, the Arabic still plays.
    const t = setTimeout(() => speakArabic(arabicAfter, 0.8), muted ? delay : delay + 300);
    return () => clearTimeout(t);
  }, [arabicAfter, muted]);

  return null;
}
