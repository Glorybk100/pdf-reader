import { useEffect, useReducer, useRef } from 'react';

import { subscribe, type Topic } from './db';

/** Runs a synchronous query and re-runs it whenever one of `topics` changes. */
export function useQuery<T>(run: () => T, topics: Topic[], deps: unknown[] = []): T {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(
    () => subscribe((t) => topics.includes(t) && bump()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topics.join()]
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => bump(), deps);
  return run();
}
