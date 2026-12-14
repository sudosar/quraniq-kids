/**
 * ParentGate — the grown-ups' corner (A6).
 *
 * A solid 🔒 "Grown-ups" pill in the bottom-left corner of Home (kept off
 * game screens so it never covers a play area). The gate is the
 * PRESS-AND-HOLD of 2 seconds (a ring fills while holding), not
 * invisibility: a grown-up must be able to find it, and a toddler
 * tapping around won't hold for 2 s by accident. A quick tap shows a
 * brief "Hold for grown-ups" hint and does nothing else. Inside are
 * the controls a child should not reach:
 *   - Voice guide on/off (was a mute button on every InstructionBar),
 *   - Report a problem (was the floating 🐛 over the play area),
 *   - Enable shake to report (iOS asks motion permission from this tap),
 *   - Reset progress (uses ProgressContext.resetProgress; asks first).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Volume2, VolumeX, Bug, RotateCcw, Vibrate, X } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { useProgress } from '@/contexts/ProgressContext';
import { isVoiceMuted, setVoiceMuted } from '@/lib/gameEngine';
import {
  SHAKE_REPORT_CHANGED_EVENT,
  hasSessionMotionPermission,
  isShakeReportEnabled,
  isShakeSupported,
  likelyHasMotionSensor,
  needsMotionPermission,
  requestMotionPermission,
  setShakeReportEnabled,
} from '@/lib/shakeReport';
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
  const [shakePref, setShakePref] = useState<boolean>(() => isShakeReportEnabled());
  const [shakeSession, setShakeSession] = useState<boolean>(() => hasSessionMotionPermission());
  const [shakeDenied, setShakeDenied] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStartedAt = useRef<number | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handler = () => setMuted(isVoiceMuted());
    window.addEventListener(MUTE_EVENT, handler);
    return () => window.removeEventListener(MUTE_EVENT, handler);
  }, []);

  useEffect(() => {
    const sync = () => {
      setShakePref(isShakeReportEnabled());
      setShakeSession(hasSessionMotionPermission());
    };
    sync();
    window.addEventListener(SHAKE_REPORT_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SHAKE_REPORT_CHANGED_EVENT, sync);
  }, []);

  const cancelHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    holdStartedAt.current = null;
    setHolding(false);
  }, []);

  const startHold = useCallback(() => {
    cancelHold();
    setShowHint(false);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    holdStartedAt.current = Date.now();
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      holdStartedAt.current = null;
      setHolding(false);
      setConfirmReset(false);
      setOpen(true);
    }, HOLD_MS);
  }, [cancelHold]);

  // A quick tap must not open the gate; show the hint instead.
  const endHoldWithHint = useCallback(() => {
    const started = holdStartedAt.current;
    cancelHold();
    if (started !== null && Date.now() - started < HOLD_MS) {
      setShowHint(true);
      if (hintTimer.current) clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setShowHint(false), 1800);
    }
  }, [cancelHold]);

  useEffect(
    () => () => {
      cancelHold();
      if (hintTimer.current) clearTimeout(hintTimer.current);
    },
    [cancelHold],
  );

  const close = () => {
    setOpen(false);
    setConfirmReset(false);
  };

  const toggleVoice = () => {
    const next = !isVoiceMuted();
    setVoiceMuted(next);
    setMuted(next);
  };

  // Honest shake state: "on" only when this session truly has permission.
  // On iOS a stored preference alone is not on — it needs a fresh grant.
  const shakeSupported = isShakeSupported() && likelyHasMotionSensor();
  const shakeOn = shakePref && shakeSession;
  const shakeNeedsReEnable = shakePref && needsMotionPermission() && !shakeSession;

  const toggleShake = async () => {
    if (!shakeSupported) return;
    if (shakeOn) {
      setShakeDenied(false);
      setShakeReportEnabled(false);
      return;
    }
    // Turning on. This tap IS the user gesture iOS requires, so ask now
    // (first thing, before anything else can steal the gesture).
    if (needsMotionPermission() && !hasSessionMotionPermission()) {
      const result = await requestMotionPermission();
      if (result === 'granted') {
        setShakeDenied(false);
        setShakeReportEnabled(true);
      } else {
        // Denied or unsupported: stay off and say so, don't claim on.
        setShakeDenied(result === 'denied');
        setShakeReportEnabled(false);
      }
      return;
    }
    setShakeDenied(false);
    setShakeReportEnabled(true);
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
      {/* The corner button: hold for 2 s to open. Solid and labelled so a
          grown-up can find it; the 2 s hold, not faintness, is the gate. */}
      {!open && (
        <div
          className="fixed z-[9000]"
          style={{
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
            left: 'calc(env(safe-area-inset-left, 0px) + 12px)',
          }}
        >
          {showHint && (
            <div
              role="status"
              className="absolute bottom-full left-0 mb-2 whitespace-nowrap rounded-full bg-teal-900 px-3 py-1.5 text-xs font-bold text-white shadow-lg"
            >
              Hold for grown-ups
            </div>
          )}
          <button
            aria-label="Grown-ups: press and hold for 2 seconds"
            title="Grown-ups: press and hold"
            onPointerDown={startHold}
            onPointerUp={endHoldWithHint}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onContextMenu={e => e.preventDefault()}
            className="relative flex min-h-11 min-w-11 items-center gap-2 rounded-full border-2 border-teal-800 bg-white py-2.5 pl-3 pr-4 text-teal-900 shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
            style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
          >
            <span className="relative flex h-6 w-6 items-center justify-center">
              {/* Fill ring while holding */}
              <svg className="absolute -inset-1.5 h-9 w-9 -rotate-90 pointer-events-none" viewBox="0 0 44 44" aria-hidden="true">
                <circle
                  cx="22" cy="22" r="20" fill="none" stroke="#0D7377" strokeWidth="3.5"
                  strokeDasharray={125.7}
                  strokeDashoffset={holding ? 0 : 125.7}
                  style={{ transition: holding ? `stroke-dashoffset ${HOLD_MS}ms linear` : 'none' }}
                />
              </svg>
              <Lock className="h-5 w-5 text-teal-800 pointer-events-none" />
            </span>
            <span className="text-sm font-bold leading-none pointer-events-none">Grown-ups</span>
          </button>
        </div>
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

                {/* Enable shake to report — this tap is the gesture iOS
                    needs for DeviceMotionEvent.requestPermission(). */}
                <div>
                  <button
                    onClick={toggleShake}
                    disabled={!shakeSupported}
                    aria-pressed={shakeOn}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 hover:border-teal-300 text-left disabled:opacity-60 disabled:hover:border-gray-200"
                  >
                    <span className="flex items-center gap-3">
                      <Vibrate className={`w-5 h-5 ${shakeOn ? 'text-teal-600' : 'text-gray-400'}`} />
                      <span>
                        <span className="block font-semibold text-gray-800">Shake to report a problem</span>
                        <span className="block text-xs text-gray-500">
                          {!shakeSupported
                            ? 'Only on phones and tablets with a motion sensor'
                            : shakeDenied
                              ? 'Permission not allowed — you can still report from here'
                              : shakeNeedsReEnable
                                ? 'Tap to turn it back on for this visit'
                                : 'Shake on any screen; the report includes that screen'}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-sm font-bold px-3 py-1 rounded-full ${
                        shakeOn
                          ? 'bg-teal-100 text-teal-700'
                          : shakeNeedsReEnable
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {!shakeSupported ? 'N/A' : shakeOn ? 'On' : shakeNeedsReEnable ? 'Enable' : 'Off'}
                    </span>
                  </button>
                  {shakeDenied && (
                    <p className="mt-2 px-1 text-xs text-red-600">
                      Motion permission was not allowed, so shake stays off. Tap the toggle again to try again, or use Report a problem above.
                    </p>
                  )}
                </div>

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
