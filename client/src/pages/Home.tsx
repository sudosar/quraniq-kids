/**
 * Home Page - QuranIQ Kids
 * Design: Celestial Garden theme
 * Full-screen hero with mascot, app title, and start button
 * Warm teal + golden amber palette, large touch targets for toddlers
 */

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { Map as MapIcon, Play } from 'lucide-react';
import { useProgress } from '@/contexts/ProgressContext';
import { MASCOT } from '@/lib/assets';
import { getNextActivity } from '@/lib/curriculum';
import HilalSays from '@/components/HilalSays';
import ParentGate from '@/components/ParentGate';
import { HILAL_LINES } from '@/lib/narrationLines';



export default function Home() {
  const [, navigate] = useLocation();
  const { stars, streakDays, completedLessons, isLetterPassed, getDueLetters } = useProgress();

  // A5: one big Play button that goes straight to the next thing — a due
  // Review if one is waiting, otherwise the current unlocked letter.
  const next = useMemo(
    () => getNextActivity({ completedLessons, isLetterPassed, dueLetterIds: getDueLetters() }),
    [completedLessons, isLetterPassed, getDueLetters],
  );
  // What the button shows besides ▶: the letter itself, or 🔁 for review.
  const nextBadge =
    next.kind === 'letter' ? next.letter.letter :
    next.kind === 'review' ? '🔁' :
    next.kind === 'skill' ? '📖' : '🌙';

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center">
      {/* Background */}
      {/* Dusk sky: deep teal night fading to a warm amber horizon */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #0B3D4A 0%, #0D7377 45%, #3FA796 70%, #F5C76B 100%)' }}
      />
      
      {/* Overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20" />

      {/* Stars counter - top right */}
      {stars > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-6 right-6 flex items-center gap-2 bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg"
        >
          <span className="text-lg">🌙</span>
          <span className="font-bold text-lg text-gray-800" style={{ fontFamily: 'var(--font-heading)' }}>{stars}</span>
        </motion.div>
      )}

      {/* Streak badge - top left */}
      {streakDays > 1 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-6 left-6 flex items-center gap-2 bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg"
        >
          <span className="text-lg">🔥</span>
          <span className="font-bold text-gray-800" style={{ fontFamily: 'var(--font-heading)' }}>{streakDays} days</span>
        </motion.div>
      )}

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
        {/* Mascot */}
        <motion.img
          src={MASCOT}
          alt="Hilal the Moon"
          className="w-36 h-36 md:w-48 md:h-48 drop-shadow-2xl"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
        />

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h1 
            className="text-5xl md:text-7xl font-extrabold text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            QuranIQ Kids
          </h1>
          <p className="text-xl md:text-2xl text-white/90 mt-2 font-semibold drop-shadow-md" style={{ fontFamily: 'var(--font-body)' }}>
            Learn to Read the Quran
          </p>
        </motion.div>

        {/* A5: Hilal greets the child (spoken once they've tapped anything) */}
        <HilalSays text={HILAL_LINES.welcome} />

        {/* A5: ONE big Play button → straight into the next activity */}
        <motion.button
          onClick={() => navigate(next.path)}
          aria-label="Play"
          className="mt-8 flex items-center gap-4 pl-8 pr-10 py-5 bg-gradient-to-r from-amber-400 to-amber-500 text-white text-3xl md:text-4xl font-bold rounded-full shadow-[0_8px_30px_rgba(245,166,35,0.5)] hover:shadow-[0_12px_40px_rgba(245,166,35,0.7)] active:scale-95 transition-all"
          style={{ fontFamily: 'var(--font-heading)' }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0, scale: [1, 1.04, 1] }}
          transition={{ delay: 0.8, type: 'spring', scale: { duration: 1.8, repeat: Infinity, delay: 1.5 } }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="w-14 h-14 rounded-full bg-white/25 flex items-center justify-center">
            <Play className="w-8 h-8 fill-white" />
          </span>
          <span>Play</span>
          <span
            className={`w-14 h-14 rounded-full bg-white flex items-center justify-center ${next.kind === 'letter' ? 'arabic-text text-4xl' : 'text-3xl'}`}
            style={next.kind === 'letter' ? { color: next.letter.color, fontFamily: '"Amiri", "Noto Naskh Arabic", serif' } : undefined}
            aria-hidden="true"
          >
            {nextBadge}
          </span>
        </motion.button>

        {/* Secondary: the map, for choosing something else */}
        <motion.button
          onClick={() => navigate('/levels')}
          aria-label="My Journey"
          className="mt-3 flex items-center gap-3 px-7 py-3 bg-white/90 text-teal-700 text-xl font-bold rounded-full shadow-lg active:scale-95 transition-all"
          style={{ fontFamily: 'var(--font-heading)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <MapIcon className="w-7 h-7" />
          My Journey
        </motion.button>
      </div>

      {/* A6: grown-ups' corner (press and hold 2 s) — on Home only, so it
          never sits over a game or the map's bottom navigation. */}
      <ParentGate />

      {/* Floating decorative elements */}
      <motion.div
        className="absolute top-20 left-10 w-4 h-4 bg-yellow-300 rounded-full opacity-60"
        animate={{ y: [0, -10, 0], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <motion.div
        className="absolute top-40 right-16 w-3 h-3 bg-yellow-200 rounded-full opacity-50"
        animate={{ y: [0, -8, 0], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
      />
      <motion.div
        className="absolute bottom-32 left-20 w-2 h-2 bg-white rounded-full opacity-40"
        animate={{ y: [0, -6, 0], opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2, repeat: Infinity, delay: 1 }}
      />
    </div>
  );
}
