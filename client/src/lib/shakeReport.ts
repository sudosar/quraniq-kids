/**
 * Shake-to-report (rage shake) — detection and permission plumbing.
 *
 * A deliberate shake on any screen opens the same bug report as the
 * grown-ups' corner (BugNub, via openBugReport), so the screenshot is
 * of the screen where the problem happened. The gate against accidents
 * is the detector below: it needs several sharp direction reversals
 * inside ~1 s, which normal play, walking, or handing the device over
 * do not produce. A child shaking in frustration can still fire it —
 * that is accepted, because the report modal is only an overlay: it
 * dismisses with one tap and never touches game state.
 *
 * iOS/iPadOS note: DeviceMotionEvent.requestPermission() exists only
 * there and must be called from a real user gesture (the toggle in
 * ParentGate). Without it, motion events silently never arrive.
 * Permission does not reliably survive to a later session, so the
 * "on" state is honest: it is only claimed when this session actually
 * has permission, not merely because a preference was stored.
 */

const STORAGE_KEY = 'quraniq-kids-shake-report-enabled';
export const SHAKE_REPORT_CHANGED_EVENT = 'quraniq-shake-report-changed';

/** True only once requestPermission() has said "granted" in THIS session. */
let sessionPermissionGranted = false;

type DeviceMotionWithPermission = {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

function motionCtor(): DeviceMotionWithPermission | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { DeviceMotionEvent?: DeviceMotionWithPermission }).DeviceMotionEvent;
}

/** Whether this browser exposes a motion-sensor API at all. */
export function isShakeSupported(): boolean {
  return motionCtor() !== undefined;
}

/** iOS/iPadOS Safari needs an explicit, gesture-driven permission grant. */
export function needsMotionPermission(): boolean {
  return typeof motionCtor()?.requestPermission === 'function';
}

/** Heuristic for "probably has a real sensor" (phones/tablets, not desktops). */
export function likelyHasMotionSensor(): boolean {
  if (typeof window === 'undefined') return false;
  if (needsMotionPermission()) return true;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

/** The stored preference: the parent wants shake-to-report when it can run. */
export function isShakeReportEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setShakeReportEnabled(enabled: boolean) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(SHAKE_REPORT_CHANGED_EVENT));
}

/**
 * Whether motion permission is usable right now. On platforms without
 * a permission API (Android), support implies usable; on iOS it is
 * true only after a grant in this session.
 */
export function hasSessionMotionPermission(): boolean {
  if (!isShakeSupported()) return false;
  if (!needsMotionPermission()) return true;
  return sessionPermissionGranted;
}

/** Shake detection should be live right now (preference + real permission). */
export function isShakeActive(): boolean {
  return isShakeReportEnabled() && hasSessionMotionPermission();
}

/**
 * Ask for motion permission. MUST be called synchronously from a user
 * gesture (the grown-ups' toggle tap) or iOS will reject/ignore it.
 * Never call this on load or during play.
 */
export async function requestMotionPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  const ctor = motionCtor();
  if (!ctor) return 'unsupported';
  if (typeof ctor.requestPermission !== 'function') {
    sessionPermissionGranted = true;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SHAKE_REPORT_CHANGED_EVENT));
    }
    return 'granted';
  }
  try {
    const result = await ctor.requestPermission();
    sessionPermissionGranted = result === 'granted';
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SHAKE_REPORT_CHANGED_EVENT));
    }
    return sessionPermissionGranted ? 'granted' : 'denied';
  } catch {
    sessionPermissionGranted = false;
    return 'denied';
  }
}

// ---- Shake detector (pure, so it can be unit-tested headlessly) ----

/** Acceleration delta (m/s²) between samples that counts as a sharp jolt. */
export const SHAKE_DELTA_THRESHOLD = 22;
/** Direction reversals required inside the window to call it a shake. */
export const SHAKE_REQUIRED_REVERSALS = 3;
/** Reversals must all land inside this span. */
export const SHAKE_WINDOW_MS = 1000;
/** After firing, ignore motion this long so one shake fires once. */
export const SHAKE_COOLDOWN_MS = 2500;

export interface ShakeVector {
  x: number;
  y: number;
  z: number;
}

export interface ShakeDetector {
  /** Feed one motion sample; returns true exactly when a shake fires. */
  feed: (sample: ShakeVector, nowMs: number) => boolean;
  reset: () => void;
}

export function createShakeDetector(): ShakeDetector {
  let last: ShakeVector | null = null;
  let lastJolt: ShakeVector | null = null;
  let reversalTimes: number[] = [];
  let cooldownUntil = 0;

  const reset = () => {
    last = null;
    lastJolt = null;
    reversalTimes = [];
    cooldownUntil = 0;
  };

  const feed = (sample: ShakeVector, nowMs: number): boolean => {
    if (!Number.isFinite(sample.x) || !Number.isFinite(sample.y) || !Number.isFinite(sample.z)) {
      return false;
    }
    if (last === null) {
      last = sample;
      return false;
    }
    const delta: ShakeVector = {
      x: sample.x - last.x,
      y: sample.y - last.y,
      z: sample.z - last.z,
    };
    last = sample;
    if (nowMs < cooldownUntil) return false;

    const magnitude = Math.hypot(delta.x, delta.y, delta.z);
    if (magnitude < SHAKE_DELTA_THRESHOLD) return false;

    // A jolt. It only advances the count if it reverses the last jolt.
    if (lastJolt !== null) {
      const dot = delta.x * lastJolt.x + delta.y * lastJolt.y + delta.z * lastJolt.z;
      if (dot < 0) {
        reversalTimes = [...reversalTimes.filter(t => nowMs - t <= SHAKE_WINDOW_MS), nowMs];
        if (reversalTimes.length >= SHAKE_REQUIRED_REVERSALS) {
          reversalTimes = [];
          lastJolt = null;
          cooldownUntil = nowMs + SHAKE_COOLDOWN_MS;
          return true;
        }
      }
    }
    lastJolt = delta;
    return false;
  };

  return { feed, reset };
}
