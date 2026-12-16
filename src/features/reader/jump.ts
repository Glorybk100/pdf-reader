/** Contents/Notes screens ask the open reader to jump somewhere, then navigate back. */
export type Jump = { node?: number; page?: number };
const pending = new Map<string, Jump>();
export const requestJump = (bookId: string, j: Jump) => pending.set(bookId, j);
export const takeJump = (bookId: string) => {
  const j = pending.get(bookId);
  pending.delete(bookId);
  return j;
};
