/**
 * Hilal's English lines (A4).
 *
 * Like the Arabic clips, the English the app speaks is a CLOSED set, so
 * every line is generated once with a warm neural voice (see
 * scripts/generate-audio.py --narration) and shipped as a static clip.
 * The app looks a clip up by the exact displayed text
 * (lib/narrationClips.ts); a line without a clip falls back to the
 * device's text-to-speech, so adding a line here is always safe — it
 * just speaks with the device voice until the clips are regenerated.
 *
 * The full list (what scripts/list-audio-clips.ts --english emits) is:
 *   - every game instruction (gameEngine's game descriptions),
 *   - every lesson intro/description (LessonPage's InstructionBar),
 *   - the fixed lines below: praise, transitions, nudges, celebrations.
 *
 * Keep lines short, warm and free of grading ("strong", "mistakes",
 * "score" etc. are deliberately absent — see the A2 no-grading rule).
 */

export const HILAL_LINES = {
  // ---- Praise (between games) ----
  // Must stay SHORT: the between-game transition lasts 2 s, and the
  // spoken line stops when it ends (each of these is under ~1.7 s).
  praiseMashallah: 'Mashallah!',
  praiseYouDidIt: 'You did it!',
  praiseGreatJob: 'Great job!',
  praiseWonderful: 'Wonderful!',
  praiseSuperstar: 'You are a superstar!',

  // ---- Transitions ----
  // Short so the next letter's Arabic name fits in the 2.5 s transition.
  nextLetter: 'Next letter!',
  playAgain: "Let's play these games again with Hilal!",
  nextGame: "Here comes the next game!",
  letsPlay: "Let's play!",
  welcome: "Assalamu alaikum! Let's play with Hilal!",
  journey: "Let's look at your journey!",

  // ---- Gentle nudges (never "wrong") ----
  nudgeTogether: "Let's try that one together.",
  nudgeAgain: 'Almost! Try again.',
  nudgeListen: 'Listen carefully, then try again.',
  nudgeLook: 'Look closely. You can do it!',

  // ---- Celebrations ----
  lessonComplete: 'Amazing! You finished the whole lesson! Mashallah!',
  skillComplete: 'Mashallah! You did it! You finished the lesson!',
  reviewComplete: 'Review done! Mashallah! You kept your letters strong!',
  reviewNothingDue: 'All caught up! Your letters are fresh and strong. Come back later!',
  reviewInstruction: "Let's keep your letters strong! Tap the right answer.",
  dailyGoal: 'Mashallah! You reached your goal for today!',
} as const;

export type HilalLineKey = keyof typeof HILAL_LINES;

/** Praise lines spoken between games (one picked at random). */
export const PRAISE_LINES: readonly string[] = [
  HILAL_LINES.praiseMashallah,
  HILAL_LINES.praiseYouDidIt,
  HILAL_LINES.praiseGreatJob,
  HILAL_LINES.praiseWonderful,
  HILAL_LINES.praiseSuperstar,
];

/** Gentle nudges spoken (sparingly) after a wrong tap. */
export const NUDGE_LINES: readonly string[] = [
  HILAL_LINES.nudgeTogether,
  HILAL_LINES.nudgeAgain,
  HILAL_LINES.nudgeListen,
  HILAL_LINES.nudgeLook,
];

export function randomPraise(): string {
  return PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
}

/**
 * Pronunciation overrides for the English voice: the displayed text
 * stays the key, but the clip is synthesised from the spoken form so
 * Arabic phrases are not read as English spelling ("Mash-allah").
 * Applied by whole-word replacement in scripts/list-audio-clips.ts.
 */
export const ENGLISH_SPEAK_OVERRIDES: Record<string, string> = {
  Mashallah: 'Maa shaa Allah',
  Alhamdulillah: 'Al-hamdu lillaah',
  Bismillah: 'Bismillaah',
  'Assalamu alaikum': 'As-salaamu alaykum',
  "Qur'an": 'Quran',
};
