import { cleanWord, paint, tokenize } from '../segments';

describe('tokenize', () => {
  it('keeps offsets', () => {
    const t = tokenize('Hello  big world');
    expect(t.map((x) => x.text)).toEqual(['Hello', '  ', 'big', ' ', 'world']);
    expect(t[2]).toMatchObject({ start: 7, end: 10, word: true });
  });
});

describe('paint', () => {
  const t = tokenize('one two three four');
  it('colours whole words and inner spaces only', () => {
    const p = paint(t, [{ start: 4, end: 13, color: 'amber' }]);
    expect(p.map((x) => !!x.color)).toEqual([false, false, true, true, true, false, false]);
  });
  it('marks selection', () => {
    const p = paint(t, [], { start: 0, end: 3 });
    expect(p[0].selected).toBe(true);
    expect(p[2].selected).toBeFalsy();
  });
});

describe('cleanWord', () => {
  it('strips punctuation and possessive', () => {
    expect(cleanWord('“deliberately,”')).toBe('deliberately');
    expect(cleanWord("nature's")).toBe('nature');
  });
});
