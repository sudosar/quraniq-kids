import { describe, it, expect } from 'vitest';
import { createShakeDetector } from './shakeReport';

// Feed alternating hard jolts on x: +30, back, +30, back ... every 100 ms.
function shakeSequence(detector: ReturnType<typeof createShakeDetector>, startAt = 0) {
  const results: boolean[] = [];
  let x = 0;
  results.push(detector.feed({ x, y: 0, z: 0 }, startAt));
  for (let i = 1; i <= 6; i++) {
    x = x === 0 ? 30 : 0;
    results.push(detector.feed({ x, y: 0, z: 0 }, startAt + i * 100));
  }
  return results;
}

describe('shake detector', () => {
  it('fires on several sharp direction reversals inside ~1s', () => {
    const detector = createShakeDetector();
    expect(shakeSequence(detector)).toContain(true);
  });

  it('fires once per shake (cooldown swallows the rest of the same shake)', () => {
    const detector = createShakeDetector();
    const first = shakeSequence(detector, 0);
    expect(first.filter(Boolean)).toHaveLength(1);
    // Keep shaking straight through the cooldown: still no second fire.
    const continued = shakeSequence(detector, 700);
    expect(continued.filter(Boolean)).toHaveLength(0);
  });

  it('ignores gentle motion like walking or normal play', () => {
    const detector = createShakeDetector();
    for (let i = 0; i < 40; i++) {
      const fired = detector.feed({ x: Math.sin(i) * 4, y: Math.cos(i) * 3, z: 1 }, i * 100);
      expect(fired).toBe(false);
    }
  });

  it('ignores a single jolt, e.g. handing the device over', () => {
    const detector = createShakeDetector();
    expect(detector.feed({ x: 0, y: 0, z: 0 }, 0)).toBe(false);
    expect(detector.feed({ x: 35, y: 0, z: 0 }, 100)).toBe(false);
    expect(detector.feed({ x: 35, y: 2, z: 0 }, 200)).toBe(false);
    expect(detector.feed({ x: 34, y: 2, z: 0 }, 300)).toBe(false);
  });

  it('ignores repeated jolts that never reverse direction', () => {
    const detector = createShakeDetector();
    expect(detector.feed({ x: 0, y: 0, z: 0 }, 0)).toBe(false);
    for (let i = 1; i <= 6; i++) {
      expect(detector.feed({ x: i * 30, y: 0, z: 0 }, i * 100)).toBe(false);
    }
  });

  it('needs the reversals inside the window, not spread over seconds', () => {
    const detector = createShakeDetector();
    let x = 0;
    detector.feed({ x, y: 0, z: 0 }, 0);
    const fired: boolean[] = [];
    for (let i = 1; i <= 6; i++) {
      x = x === 0 ? 30 : 0;
      fired.push(detector.feed({ x, y: 0, z: 0 }, i * 600));
    }
    expect(fired).not.toContain(true);
  });
});
