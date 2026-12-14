import { describe, it, expect } from 'vitest';
import { getNextActivity, getLettersForLesson } from './curriculum';

const passed = (ids: number[]) => (id: number) => ids.includes(id);
const lessonLetterIds = (lessonId: number) => getLettersForLesson(lessonId).map(l => l.id);

describe('getNextActivity (A5)', () => {
  it('starts a brand-new child on the first letter', () => {
    const next = getNextActivity({ completedLessons: [], isLetterPassed: passed([]), dueLetterIds: [] });
    expect(next).toMatchObject({ kind: 'letter', path: '/play/1/0', lessonId: 1, letterIndex: 0 });
  });

  it('prefers a due review over new letters', () => {
    const next = getNextActivity({ completedLessons: [], isLetterPassed: passed([1]), dueLetterIds: [1] });
    expect(next).toMatchObject({ kind: 'review', path: '/review', dueCount: 1 });
  });

  it('goes to the first not-yet-passed letter of the current lesson', () => {
    const [a, b] = lessonLetterIds(1);
    const next = getNextActivity({ completedLessons: [], isLetterPassed: passed([a, b]), dueLetterIds: [] });
    expect(next).toMatchObject({ kind: 'letter', path: '/play/1/2' });
  });

  it('moves to the next lesson once the previous one is complete and passed', () => {
    const next = getNextActivity({ completedLessons: [1], isLetterPassed: passed(lessonLetterIds(1)), dueLetterIds: [] });
    expect(next).toMatchObject({ kind: 'letter', path: '/play/2/0', lessonId: 2 });
  });

  it('replays the last letter when a lesson was never marked complete', () => {
    const next = getNextActivity({ completedLessons: [], isLetterPassed: passed(lessonLetterIds(1)), dueLetterIds: [] });
    expect(next).toMatchObject({ kind: 'letter', path: '/play/1/4' });
  });

  it('reaches the reading stage, then the journey map when all is done', () => {
    const allLetters = [1, 2, 3, 4, 5].flatMap(lessonLetterIds);
    const toSkill = getNextActivity({ completedLessons: [1, 2, 3, 4, 5], isLetterPassed: passed(allLetters), dueLetterIds: [] });
    expect(toSkill).toMatchObject({ kind: 'skill', path: '/skill/6' });
    const done = getNextActivity({ completedLessons: [1, 2, 3, 4, 5, 6, 7, 8, 9], isLetterPassed: passed(allLetters), dueLetterIds: [] });
    expect(done).toMatchObject({ kind: 'journey', path: '/levels' });
  });
});
