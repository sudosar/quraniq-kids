/**
 * LetterPlay - Main game orchestrator (Progressive Design)
 * 
 * Design: Celestial Garden theme
 * 
 * KEY: The game sequence adapts based on how many letters the child already knows.
 * First letter = no distractors, just reinforcement.
 * Later letters = progressively add previously learned letters as distractors.
 */

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { arabicLetters, getLettersForLesson, lessons, getAvailableDistractorCount, getProgressiveDistractors } from '@/lib/curriculum';
import { getProgressiveGameSequence, GameConfig, playCelebrationSound } from '@/lib/gameEngine';
import { useProgress } from '@/contexts/ProgressContext';
import { summariseLetterPerformance } from '@/lib/mastery';
import LetterIntroGame from './games/LetterIntroGame';
import WordCardsGame from './games/WordCardsGame';
import BubblePopGame from './games/BubblePopGame';
import TracingGame from './games/TracingGame';
import FindInWordGame from './games/FindInWordGame';
import DragToMatchGame from './games/DragToMatchGame';
import LetterSlotGame from './games/LetterSlotGame';
import SortLettersGame from './games/SortLettersGame';
import SoundMatchGame from './games/SoundMatchGame';
import CatchGame from './games/CatchGame';
import MemoryMatchGame from './games/MemoryMatchGame';
import HarakatGame from './games/HarakatGame';
import CombineLettersGame from './games/CombineLettersGame';
import WordBuildingGame from './games/WordBuildingGame';
import SentenceReadingGame from './games/SentenceReadingGame';
import InstructionBar from '@/components/InstructionBar';
import HilalSays from '@/components/HilalSays';
import { HILAL_LINES, randomPraise } from '@/lib/narrationLines';
import { MASCOT } from '@/lib/assets';


export default function LetterPlay() {
  const params = useParams<{ lessonId: string; letterIndex: string }>();
  const [, navigate] = useLocation();
  const { addStars, completeActivity, completeLesson, completedLessons, recordLetterResult, introduceLetter, isLetterPassed } = useProgress();
  
  const lessonId = parseInt(params.lessonId || '1');
  const letterIdx = parseInt(params.letterIndex || '0');
  
  const lessonLetters = useMemo(() => getLettersForLesson(lessonId), [lessonId]);
  const currentLetter = lessonLetters[letterIdx] || arabicLetters[0];
  
  // Calculate how many distractors are available (previously learned letters)
  const distractorCount = useMemo(() => 
    getAvailableDistractorCount(currentLetter, lessonId, letterIdx, completedLessons),
    [currentLetter, lessonId, letterIdx, completedLessons]
  );
  
  // Get the progressive game sequence based on available distractors
  const gameSequence = useMemo(() => 
    getProgressiveGameSequence(distractorCount),
    [distractorCount]
  );
  
  // Get actual distractor letters for games that need them
  const distractorLetters = useMemo(() => 
    getProgressiveDistractors(currentLetter, lessonId, letterIdx, completedLessons, Math.min(distractorCount, 6)),
    [currentLetter, lessonId, letterIdx, completedLessons, distractorCount]
  );
  
  // Support ?game=N query param for testing
  const searchParams = new URLSearchParams(window.location.search);
  const startGame = parseInt(searchParams.get('game') || '0');
  const [gameIndex, setGameIndex] = useState(startGame);
  const [showTransition, setShowTransition] = useState(false);
  const [totalStars, setTotalStars] = useState(0);
  const [showLessonComplete, setShowLessonComplete] = useState(false);
  const [practiceAgain, setPracticeAgain] = useState(false);

  const currentGame = gameSequence[gameIndex];

  // PROGRESSION GATE, also enforced here so a direct link cannot jump
  // past it: a letter is playable only if the previous letter was
  // passed, and a lesson only if its prerequisite lesson's letters
  // were all passed. Locked URLs bounce back to the map/grid.
  const lessonDef = lessons.find(l => l.id === lessonId);
  const prereqLesson = lessonDef?.unlockAfter
    ? lessons.find(l => l.id === lessonDef.unlockAfter)
    : undefined;
  const lessonLocked = !!prereqLesson && (
    !completedLessons.includes(prereqLesson.id) ||
    !getLettersForLesson(prereqLesson.id).every(l => isLetterPassed(l.id))
  );
  const prevLetter = letterIdx > 0 ? lessonLetters[letterIdx - 1] : undefined;
  const letterLocked = !!prevLetter && !isLetterPassed(prevLetter.id);
  useEffect(() => {
    if (lessonLocked) navigate('/levels');
    else if (letterLocked) navigate(`/lesson/${lessonId}`);
  }, [lessonLocked, letterLocked, navigate, lessonId]);

  // Mistakes reported by each assessed game for the current letter.
  // Exposure games (intro, word cards, tracing) report nothing, so a
  // letter played through only those records no mastery rep.
  const mistakesRef = useRef<number[]>([]);
  // A4: one praise line per transition, picked when the game index changes
  // (not on every render, so the spoken line doesn't flip mid-screen).
  const transitionPraise = useMemo(() => randomPraise(), [gameIndex]); // eslint-disable-line react-hooks/exhaustive-deps
  // A1: tap-proof completion — ignore any repeat onComplete for the
  // same gameIndex (double-tap, timer + button racing, etc.).
  const completedRef = useRef<number>(-1);
  // A1: navigation timeouts are tracked so they can be cancelled on
  // unmount or when the child taps ✕ and leaves the lesson.
  const navTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scheduleNavTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      navTimeoutsRef.current = navTimeoutsRef.current.filter(t => t !== id);
      fn();
    }, ms);
    navTimeoutsRef.current.push(id);
    return id;
  }, []);
  const clearNavTimeouts = useCallback(() => {
    navTimeoutsRef.current.forEach(t => clearTimeout(t));
    navTimeoutsRef.current = [];
  }, []);

  useEffect(() => {
    mistakesRef.current = [];
    setPracticeAgain(false);
    completedRef.current = -1;
  }, [currentLetter.id]);

  // A1: clear pending navigation timeouts when the screen unmounts.
  useEffect(() => {
    return () => clearNavTimeouts();
  }, [clearNavTimeouts]);

  const handleGameComplete = useCallback((starsEarned: number = 1, mistakes?: number) => {
    // A1: first completion for this gameIndex wins; repeats are ignored
    // so a double-tap cannot skip the next game or double-record mastery.
    if (completedRef.current === gameIndex) return;
    completedRef.current = gameIndex;
    if (typeof mistakes === 'number') {
      mistakesRef.current.push(mistakes);
    }
    setTotalStars(prev => prev + starsEarned);
    addStars(starsEarned);

    if (gameIndex < gameSequence.length - 1) {
      setShowTransition(true);
      scheduleNavTimeout(() => {
        setShowTransition(false);
        setGameIndex(prev => prev + 1);
      }, 2000);
    } else {
      // All games for this letter complete
      completeActivity(lessonId, `letter-${currentLetter.id}`);
      const result = summariseLetterPerformance(mistakesRef.current);
      mistakesRef.current = [];
      if (result === null) {
        introduceLetter(currentLetter.id);
      } else {
        recordLetterResult(currentLetter.id, result);
      }

      if (result !== true) {
        setPracticeAgain(true);
        setShowTransition(true);
        scheduleNavTimeout(() => {
          navigate(`/lesson/${lessonId}`);
        }, 3000);
        return;
      }

      if (letterIdx < lessonLetters.length - 1) {
        setShowTransition(true);
        playCelebrationSound();
        scheduleNavTimeout(() => {
          navigate(`/play/${lessonId}/${letterIdx + 1}`);
          setGameIndex(0);
          setShowTransition(false);
        }, 2500);
      } else {
        completeLesson(lessonId);
        playCelebrationSound();
        setShowLessonComplete(true);
      }
    }
  }, [gameIndex, gameSequence.length, letterIdx, lessonLetters.length, lessonId, currentLetter.id, addStars, completeActivity, completeLesson, recordLetterResult, introduceLetter, navigate, scheduleNavTimeout]);

  const handleSkip = useCallback(() => {
    // A1: ignore repeated skips for the same gameIndex.
    if (completedRef.current === gameIndex) return;
    if (gameIndex < gameSequence.length - 1) {
      completedRef.current = gameIndex;
      setGameIndex(prev => prev + 1);
    } else {
      handleGameComplete(0);
    }
  }, [gameIndex, gameSequence.length, handleGameComplete]);

  // Render the current game with progressive props
  const renderGame = () => {
    if (!currentGame) return null;
    
    const gameProps = {
      letter: currentLetter,
      allLetters: arabicLetters,
      lessonLetters: lessonLetters,
      distractorLetters: distractorLetters,
      distractorCount: distractorCount,
      onComplete: handleGameComplete,
      onSkip: handleSkip,
    };

    switch (currentGame.type) {
      case 'letter-intro':
        return <LetterIntroGame {...gameProps} />;
      case 'word-cards':
        return <WordCardsGame {...gameProps} />;
      case 'tracing':
        return <TracingGame {...gameProps} />;
      case 'find-in-word':
        return <FindInWordGame {...gameProps} />;
      case 'drag-to-match':
        return <DragToMatchGame {...gameProps} />;
      case 'letter-slot':
        return <LetterSlotGame {...gameProps} />;
      case 'sort-letters':
        return <SortLettersGame {...gameProps} />;
      case 'bubble-pop':
        return <BubblePopGame {...gameProps} />;
      case 'sound-match':
        return <SoundMatchGame {...gameProps} />;
      case 'catch-game':
        return <CatchGame {...gameProps} />;
      case 'memory-match':
        return <MemoryMatchGame {...gameProps} />;
      case 'harakat':
        return <HarakatGame {...gameProps} />;
      case 'combine-letters':
        return <CombineLettersGame {...gameProps} />;
      case 'word-building':
        return <WordBuildingGame {...gameProps} />;
      case 'sentence-reading':
        return <SentenceReadingGame {...gameProps} />;
      default:
        return <LetterIntroGame {...gameProps} />;
    }
  };

  // Lesson complete screen
  if (showLessonComplete) {
    const lesson = lessons.find(l => l.id === lessonId);
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-amber-100 via-amber-50 to-teal-50 p-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="text-center"
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-3 h-3 rounded-full"
              style={{
                backgroundColor: ['#F5A623', '#E8567F', '#0D7377', '#9B59B6', '#2ECC71'][i % 5],
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              initial={{ scale: 0, opacity: 1 }}
              animate={{ 
                scale: [0, 1.5, 0],
                opacity: [1, 1, 0],
                y: [0, -100 - Math.random() * 200],
                x: [(Math.random() - 0.5) * 200],
              }}
              transition={{ duration: 2, delay: i * 0.1 }}
            />
          ))}
          
          <motion.img
            src={MASCOT}
            alt="Hilal"
            className="w-32 h-32 mx-auto mb-6"
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 1, repeat: 2 }}
          />
          
          {/* A4: the celebration is spoken, not just shown */}
          <HilalSays text={HILAL_LINES.lessonComplete} />
          <h1 className="text-4xl md:text-5xl font-extrabold text-teal-700 mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
            Amazing! 🎉
          </h1>
          <p className="text-xl text-gray-600 mb-2" style={{ fontFamily: 'var(--font-body)' }}>
            You completed {lesson?.title}!
          </p>
          <div className="flex items-center justify-center gap-2 mb-8">
            <span className="text-2xl">🌙</span>
            <span className="text-2xl font-bold text-amber-600">{totalStars} moons earned!</span>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/levels')}
            className="px-8 py-4 bg-gradient-to-r from-teal-500 to-teal-600 text-white text-xl font-bold rounded-full shadow-lg"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Continue
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-amber-50">
      {/* Top bar with progress */}
      <div className="flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-sm border-b border-amber-100 z-20">
        <button
          onClick={() => { clearNavTimeouts(); navigate(`/lesson/${lessonId}`); }}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          <span className="text-xl">✕</span>
        </button>
        
        {/* Game progress dots */}
        <div className="flex items-center gap-1.5">
          {gameSequence.map((g, i) => (
            <div
              key={`${g.type}-${i}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i < gameIndex ? 'w-6 bg-teal-500' :
                i === gameIndex ? 'w-8 bg-amber-500' :
                'w-4 bg-gray-200'
              }`}
            />
          ))}
        </div>

        {/* Moons earned */}
        <div className="flex items-center gap-1 bg-amber-50 rounded-full px-3 py-1">
          <span className="text-sm">🌙</span>
          <span className="font-bold text-amber-700 text-sm">{totalStars}</span>
        </div>
      </div>

      {/* Letter indicator */}
      <div className="flex items-center justify-center gap-3 py-2 bg-gradient-to-r from-teal-50 to-amber-50">
        <span className="text-3xl font-bold arabic-text" style={{ color: currentLetter.color }}>
          {currentLetter.letter}
        </span>
        <span className="text-sm font-semibold text-gray-500">
          {currentLetter.name} • {currentGame?.title || 'Loading...'}
        </span>
      </div>

      {/* Spoken instruction — the mascot reads it aloud for non-readers */}
      {!showTransition && currentGame && (
        <InstructionBar text={currentGame.description} />
      )}

      {/* Game area */}
      <div className="flex-1 relative" style={{ minHeight: '60vh' }}>
        <AnimatePresence mode="wait">
          {showTransition ? (
            <motion.div
              key="transition"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.2 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-amber-100 to-teal-50 z-10"
            >
              {/* A4: Hilal speaks every transition */}
              {practiceAgain ? (
                <HilalSays text={HILAL_LINES.playAgain} />
              ) : gameIndex < gameSequence.length - 1 ? (
                <HilalSays text={transitionPraise} />
              ) : letterIdx < lessonLetters.length - 1 ? (
                <HilalSays text={HILAL_LINES.nextLetter} arabicAfter={lessonLetters[letterIdx + 1]?.letter} />
              ) : (
                <HilalSays text={HILAL_LINES.praiseYouDidIt} />
              )}
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: 2 }}
                className="text-6xl mb-4"
              >
                🌙
              </motion.div>
              <h2 className="text-2xl font-bold text-teal-700" style={{ fontFamily: 'var(--font-heading)' }}>
                {practiceAgain ? `Let's play with ${currentLetter.name} again!` :
                 gameIndex < gameSequence.length - 1 ? 'Great job!' :
                 letterIdx < lessonLetters.length - 1 ? `Next: ${lessonLetters[letterIdx + 1]?.name}!` : 'All done!'}
              </h2>
              {practiceAgain && (
                <p className="text-gray-600 mt-2 text-center px-6">
                  Let's play the games again with Hilal!
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`game-${gameIndex}-${letterIdx}`}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="absolute inset-0"
            >
              {renderGame()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
