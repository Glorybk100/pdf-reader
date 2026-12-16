/**
 * Android "Open with Reader" on a PDF arrives as a content:// (or file://) URL.
 * Expo Router would try to route it as a path, so send it to the import screen instead.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^(content|file):\/\//i.test(path)) return `/import?uri=${encodeURIComponent(path)}`;
  } catch {}
  return path;
}
