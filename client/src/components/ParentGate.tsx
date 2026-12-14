/**
 * ParentGate — the grown-ups' corner (A6).
 *
 * A small, faded 🔒 button in the bottom-left corner of Home (kept off
 * game screens so it never covers a play area). A quick tap does
 * nothing; it opens only after a PRESS-AND-HOLD of 2 seconds (a ring
 * fills while holding), which a toddler tapping around won't do by
 * accident. Inside are the controls a child should not reach:
 *   - Voice guide on/off (was a mute button on every InstructionBar),
 *   - Report a problem (was the floating 🐛 over the play area),
 *   - Reset progress (uses ProgressContext.resetProgress; asks first).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Volume2, VolumeX, Bug, RotateCcw, X } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { useProgress } from '@/contexts/ProgressContext';
import { isVoiceMuted, setVoiceMuted } from '@/lib/gameEngine';
import { openBugReport } from './BugNub';

const HOLD_MS = 2000;
const MUTE_EVENT = 'quraniq-voice-muted-changed';

export default function ParentGate() {
  const [, navigate] = useLocation();
  const { resetProgress } = useProgress();
  const [open, setOpen] = useState(false);
  const [holding, setHolding] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isVoiceMuted());
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handler = () => setMuted(isVoiceMuted());
    window.addEventListener(MUTE_EVENT, handler);
    return () => window.removeEventListener(MUTE_EVENT, handler);
  }, []);

  const cancelHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  }, []);

  const startHold = useCallback(() => {
    cancelHold();
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      setHolding(false);
      setConfirmReset(false);
      setOpen(true);
    }, HOLD_MS);
  }, [cancelHold]);

  useEffect(() => () => cancelHold(), [cancelHold]);

  const close = () => {
    setOpen(false);
    setConfirmReset(false);
  };

  const toggleVoice = () => {
    const next = !isVoiceMuted();
    setVoiceMuted(next);
    setMuted(next);
  };

  const reportProblem = () => {
    close();
    // Let the panel disappear first so it isn't in the screenshot.
    setTimeout(openBugReport, 250);
  };

  const doReset = () => {
    resetProgress();
    close();
    toast.success('Progress reset. A fresh start!');
    navigate('/');
  };

  return (
    <>
      {/* The corner button: hold for 2 s to open */}
      {!open && (
        <button
          aria-label="Grown-ups: press and hold for 2 seconds"
          title="Grown-ups: press and hold"
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onContextMenu={e => e.preventDefault()}
          className="fixed bottom-3 left-3 z-[9000] w-9 h-9 rounded-full bg-white/60 border border-gray-200 flex items-center justify-center opacity-50 hover:opacity-80 transition-opacity"
          style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
        >
          {/* Fill ring while holding */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 36 36">
            <circle
              cx="18" cy="18" r="16" fill="none" stroke="#0D7377" strokeWidth="3"
              strokeDasharray={100.5}
              strokeDashoffset={holding ? 0 : 100.5}
              style={{ transition: holding ? `stroke-dashoffset ${HOLD_MS}ms linear` : 'none' }}
            />
          </svg>
          <Lock className="w-4 h-4 text-gray-500 pointer-events-none" />
        </button>
      )}

      {/* The grown-ups' panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[9500] bg-black/50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-teal-700 text-white px-4 py-3 flex items-center justify-between">
                <h3 className="font-bold text-lg">Grown-ups' corner</h3>
                <button onClick={close} aria-label="Close" className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                {/* Voice guide */}
                <button
                  onClick={toggleVoice}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 hover:border-teal-300 text-left"
                >
                  <span className="flex items-center gap-3">
                    {muted ? <VolumeX className="w-5 h-5 text-gray-400" /> : <Volume2 className="w-5 h-5 text-teal-600" />}
                    <span>
                      <span className="block font-semibold text-gray-800">Hilal's voice guide</span>
                      <span className="block text-xs text-gray-500">Spoken instructions and praise</span>
                    </span>
                  </span>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${muted ? 'bg-gray-100 text-gray-500' : 'bg-teal-100 text-teal-700'}`}>
                    {muted ? 'Off' : 'On'}
                  </span>
                </button>

                {/* Report a problem */}
                <button
                  onClick={reportProblem}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 hover:border-amber-300 text-left"
                >
                  <Bug className="w-5 h-5 text-amber-600" />
                  <span>
                    <span className="block font-semibold text-gray-800">Report a problem</span>
                    <span className="block text-xs text-gray-500">Tell the developers what went wrong</span>
                  </span>
                </button>

                {/* Reset progress */}
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 hover:border-red-300 text-left"
                  >
                    <RotateCcw className="w-5 h-5 text-red-500" />
                    <span>
                      <span className="block font-semibold text-gray-800">Reset progress</span>
                      <span className="block text-xs text-gray-500">Start again from the first letter</span>
                    </span>
                  </button>
                ) : (
                  <div className="px-4 py-3 rounded-xl border-2 border-red-200 bg-red-50">
                    <p className="text-sm text-red-700 font-semibold mb-3">
                      Erase all letters, moons and progress on this device? This can't be undone.
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => setConfirmReset(false)} className="flex-1 py-2 rounded-lg bg-white border border-gray-200 font-semibold text-gray-700">
                        Cancel
                      </button>
                      <button onClick={doReset} className="flex-1 py-2 rounded-lg bg-red-500 text-white font-bold">
                        Yes, reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
