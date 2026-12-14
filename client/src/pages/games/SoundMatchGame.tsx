/**
 * Sound Match Game - Progressive Version
 * 
 * Design: Celestial Garden theme
 * 
 * Hear a letter sound, pick the correct letter from choices.
 * ONLY shows the current letter + previously learned letters as options.
 * 
 * This game REQUIRES at least 1 distractor (minDistractors: 1 in gameEngine).
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArabicLetter } from '@/lib/curriculum';
import { speakArabic, speakArabicIfAllowed, playCorrectSound, playWrongSound, shuffleArray } from '@/lib/gameEngine';

interface Props {
  letter: ArabicLetter;
  allLetters: ArabicLetter[];
  lessonLetters: ArabicLetter[];
  distractorLetters: ArabicLetter[];
  distractorCount: number;
  onComplete: (stars: number, mistakes?: number) => void;
  onSkip: () => void;
}

interface Round {
  target: ArabicLetter;
  options: ArabicLetter[];
}

export default function SoundMatchGame({ letter, distractorLetters, onComplete }: Props) {
  const [currentRound, setCurrentRound] = useState(0);
  // A2: gentle retry — a wrong tap wobbles and glows the right answer,
  // then the child tries the same round again. No auto-reveal advance.
  const [correctIndex, setCorrectIndex] = useState<number | null>(null);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [showHintGlow, setShowHintGlow] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const mistakesRef = useRef(0);
  const advancingRef = useRef(false);

  const TOTAL_ROUNDS = 3;

  // Build rounds: the current letter first, then previously learned
  // letters, cycling through the pool so no two rounds in a row play
  // the same sound (issue #30: rounds 1-2 always targeted the current
  // letter and round 3 was a coin flip, so all three rounds could play
  // the same letter). Distractors are the other pool letters only.
  const rounds = useMemo(() => {
    const pool = [letter, ...shuffleArray(distractorLetters.slice(0, 3))];
    const result: Round[] = [];

    for (let i = 0; i < TOTAL_ROUNDS; i++) {
      const target = pool[i % pool.length];
      const distractors = shuffleArray(
        pool.filter((d) => d.id !== target.id),
      ).slice(0, 3);
      result.push({ target, options: shuffleArray([target, ...distractors]) });
    }

    return result;
  }, [letter, distractorLetters]);

  const round = rounds[currentRound];

  const playSound = useCallback(() => {
    if (!round) return;
    setIsSpeaking(true);
    speakArabic(round.target.letter, 0.7);
    setTimeout(() => setIsSpeaking(false), 1000);
  }, [round]);

  useEffect(() => {
    if (round && !showResult) {
      const timer = setTimeout(() => {
        if (round) speakArabicIfAllowed(round.target.letter, 0.7);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [currentRound, round, showResult]);

  const handleSelect = useCallback((optionIndex: number) => {
    if (!round || advancingRef.current || correctIndex !== null) return;

    const option = round.options[optionIndex];
    const correct = option.id === round.target.id;

    if (correct) {
      advancingRef.current = true;
      setCorrectIndex(optionIndex);
      setWrongIndex(null);
      playCorrectSound();
      setTimeout(() => {
        if (currentRound < TOTAL_ROUNDS - 1) {
          setCurrentRound(prev => prev + 1);
          setCorrectIndex(null);
          setShowHintGlow(false);
          advancingRef.current = false;
        } else {
          setShowResult(true);
          const stars = mistakesRef.current === 0 ? 2 : 1;
          setTimeout(() => onComplete(stars, mistakesRef.current), 1200);
        }
      }, 900);
    } else {
      // A2: gentle wobble + glow on the right answer, then retry same round.
      mistakesRef.current += 1;
      playWrongSound();
      setWrongIndex(optionIndex);
      setShowHintGlow(true);
      setTimeout(() => setWrongIndex(null), 650);
    }
  }, [round, currentRound, correctIndex, onComplete]);

  if (!round) return null;

  return (
    <div className="h-full flex flex-col items-center justify-center px-6 py-6">
      {/* Round indicator */}
      <div className="flex items-center gap-2 mb-6">
        {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full transition-all ${
              i < currentRound ? 'bg-teal-500' :
              i === currentRound ? 'w-4 h-4 bg-amber-500' :
              'bg-gray-200'
            }`}
          />
        ))}
      </div>

      {/* Question */}
      <h3 className="text-xl font-bold text-gray-700 mb-6" style={{ fontFamily: 'var(--font-heading)' }}>
        Which letter makes this sound?
      </h3>
      
      {/* Speaker button */}
      <motion.button
        onClick={playSound}
        className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 shadow-xl flex items-center justify-center mx-auto mb-2"
        whileTap={{ scale: 0.9 }}
        animate={isSpeaking ? { scale: [1, 1.1, 1] } : {}}
        transition={isSpeaking ? { duration: 0.3, repeat: 3 } : {}}
      >
        <span className="text-4xl">🔊</span>
      </motion.button>
      <p className="text-sm text-gray-400 mb-6">Tap to hear again</p>

      {/* Options grid - ONLY current + previously learned letters */}
      <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
        {round.options.map((option, i) => {
          const isCorrectOption = option.id === round.target.id;
          const isJustCorrect = correctIndex === i;
          const isJustWrong = wrongIndex === i;
          const glowCorrect = showHintGlow && isCorrectOption && correctIndex === null;

          let bgClass = 'bg-white border-2 border-gray-100 hover:border-amber-300';
          if (isJustCorrect) bgClass = 'bg-teal-50 border-2 border-teal-400 shadow-[0_0_18px_rgba(13,115,119,0.35)]';
          else if (glowCorrect) bgClass = 'bg-amber-50 border-2 border-amber-300 shadow-[0_0_16px_rgba(245,166,35,0.45)]';

          return (
            <motion.button
              key={`${currentRound}-${option.id}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: isJustWrong ? [0, -2, 2, -1, 0] : 0,
              }}
              transition={{ delay: i * 0.1, rotate: { duration: 0.45 } }}
              onClick={() => handleSelect(i)}
              className={`p-6 rounded-2xl shadow-md transition-all relative ${bgClass}`}
              whileTap={{ scale: 0.95 }}
              disabled={correctIndex !== null}
            >
              <span className="text-4xl arabic-text block" style={{ color: option.color }}>
                {option.letter}
              </span>
              <span className="text-sm text-gray-500 mt-1 block">{option.name}</span>

              {isJustCorrect && (
                <span className="text-lg mt-1 block">⭐</span>
              )}
            </motion.button>
          );
        })}
      </div>
      {showHintGlow && correctIndex === null && (
        <p className="text-sm text-amber-600 mt-4 font-medium">Try the glowing one!</p>
      )}

      {/* Result overlay */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-20"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-center"
            >
              <span className="text-5xl block mb-3">🎉</span>
              <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: '#0D7377' }}>
                Great ears!
              </p>
              <p className="text-gray-500 mt-1">You listened so well!</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
