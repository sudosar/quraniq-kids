/**
 * ShakeToReport — global host for rage-shake bug reports.
 *
 * Mounted once in App so it works from ANY route (Home, games, map).
 * When shake-to-report is on and this session has motion permission,
 * it listens to `devicemotion`; a deliberate shake (see shakeReport.ts
 * for the tuning) fires the exact same window event as the grown-ups'
 * corner, so BugNub captures the current screen. Firing only opens an
 * overlay modal — it never navigates or resets anything, so no game
 * state is lost, and the modal closes with its ✕ or a backdrop tap.
 *
 * It never requests permission itself: on iOS that requires a user
 * gesture, which is the toggle inside ParentGate.
 */
import { useEffect, useState } from 'react';
import { openBugReport } from './BugNub';
import {
  SHAKE_REPORT_CHANGED_EVENT,
  createShakeDetector,
  isShakeActive,
} from '@/lib/shakeReport';

export default function ShakeToReport() {
  const [active, setActive] = useState<boolean>(() => isShakeActive());

  useEffect(() => {
    const sync = () => setActive(isShakeActive());
    sync();
    window.addEventListener(SHAKE_REPORT_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SHAKE_REPORT_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const detector = createShakeDetector();
    const onMotion = (event: DeviceMotionEvent) => {
      if (document.visibilityState === 'hidden') return;
      // Prefer gravity-free acceleration; fall back where unavailable.
      const acc = event.acceleration ?? event.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;
      if (detector.feed({ x: acc.x, y: acc.y, z: acc.z }, performance.now())) {
        openBugReport();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [active]);

  return null;
}
