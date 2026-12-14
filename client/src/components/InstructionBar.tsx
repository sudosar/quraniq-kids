/**
 * InstructionBar — the mascot speaks each screen's instruction aloud.
 *
 * Toddlers can't read, so every game screen shows Hilal with the
 * instruction text AND narrates it automatically (respecting the global
 * voice-guide mute). A speaker button replays it. (A6: the mute toggle
 * moved to the grown-ups' corner, ParentGate, so a child can't silence
 * the guide for good by accident.)
 *
 * Rendering this once in the game shell (LetterPlay / SkillPlay) gives
 * every game spoken instructions from a single place.
 */

import { motion } from 'framer-motion';
import { useNarration } from '@/hooks/useNarration';
import { MASCOT } from '@/lib/assets';
import { narrationClipUrl } from '@/lib/narrationClips';


interface InstructionBarProps {
  /** The kid-facing instruction to show and speak. */
  text: string;
  /** Optional recorded clip to play instead of synthetic speech. */
  audioUrl?: string;
}

export default function InstructionBar({ text, audioUrl }: InstructionBarProps) {
  // A4: Hilal's generated voice clip for this line, when one exists;
  // narrate() falls back to device TTS otherwise.
  const { replay } = useNarration(text, {
    audioUrl: audioUrl ?? narrationClipUrl(text),
  });

  return (
    <div className="flex items-center gap-3 px-4 py-2">
      {/* Mascot — bobs gently, tap to hear the instruction again */}
      <motion.button
        onClick={replay}
        aria-label="Hear the instruction again"
        className="flex-shrink-0"
        whileTap={{ scale: 0.9 }}
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <img src={MASCOT} alt="Hilal" className="w-11 h-11 drop-shadow" />
      </motion.button>

      {/* Spoken instruction */}
      <motion.div
        key={text}
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 bg-white rounded-2xl rounded-bl-none px-4 py-2 shadow-sm border border-amber-100"
      >
        <p className="text-sm md:text-base text-gray-700 font-medium leading-snug" style={{ fontFamily: 'var(--font-body)' }}>
          {text}
        </p>
      </motion.div>

      {/* Replay control (A6: mute lives in the parent corner now) */}
      <button
        onClick={replay}
        aria-label="Play instruction"
        className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 hover:bg-amber-200 flex items-center justify-center transition-colors"
      >
        <span className="text-lg">🔊</span>
      </button>
    </div>
  );
}
