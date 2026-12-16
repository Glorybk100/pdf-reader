import { db, notify, uid } from './db';
import type { Session } from './types';

const DAY = 86400000;
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const sessions = {
  record(bookId: string, startedAt: number, progressFrom: number, progressTo: number) {
    const endedAt = Date.now();
    if (endedAt - startedAt < 20_000) return; // ignore peeks
    db.runSync(
      'INSERT INTO sessions (id, bookId, startedAt, endedAt, progressFrom, progressTo) VALUES (?, ?, ?, ?, ?, ?)',
      uid(),
      bookId,
      startedAt,
      endedAt,
      progressFrom,
      progressTo
    );
    notify('sessions');
  },
  /** Minutes read per day for the last `days` days (oldest first). */
  minutesByDay(days = 7) {
    const from = startOfDay(Date.now()) - (days - 1) * DAY;
    const rows = db.getAllSync<Session>('SELECT * FROM sessions WHERE endedAt >= ?', from);
    const out = Array.from({ length: days }, (_, i) => ({ day: from + i * DAY, minutes: 0 }));
    for (const s of rows) {
      const i = Math.floor((startOfDay(s.startedAt) - from) / DAY);
      if (out[i]) out[i].minutes += (s.endedAt - s.startedAt) / 60000;
    }
    return out.map((d) => ({ ...d, minutes: Math.round(d.minutes) }));
  },
  todayMinutes() {
    const r = db.getFirstSync<{ ms: number }>(
      'SELECT COALESCE(SUM(endedAt - startedAt), 0) AS ms FROM sessions WHERE startedAt >= ?',
      startOfDay(Date.now())
    );
    return Math.round((r?.ms ?? 0) / 60000);
  },
  /** Consecutive days (ending today or yesterday) with any reading. */
  streak() {
    const rows = db.getAllSync<{ d: number }>(
      'SELECT DISTINCT startedAt AS d FROM sessions ORDER BY startedAt DESC LIMIT 2000'
    );
    const days = new Set(rows.map((r) => startOfDay(r.d)));
    let day = startOfDay(Date.now());
    if (!days.has(day)) day -= DAY;
    let n = 0;
    while (days.has(day)) {
      n++;
      day -= DAY;
    }
    return n;
  },
  totals() {
    const r = db.getFirstSync<{ ms: number; n: number }>(
      'SELECT COALESCE(SUM(endedAt - startedAt), 0) AS ms, COUNT(*) AS n FROM sessions'
    );
    const finished = db.getFirstSync<{ c: number }>(
      'SELECT COUNT(*) AS c FROM books WHERE finishedAt IS NOT NULL'
    );
    return {
      hours: Math.round(((r?.ms ?? 0) / 3600000) * 10) / 10,
      sessions: r?.n ?? 0,
      finished: finished?.c ?? 0,
    };
  },
};
