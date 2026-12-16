import { createContext, useContext, useRef, type ReactNode } from 'react';

import { PdfTextExtractor, type PdfTextExtractorHandle } from './PdfTextExtractor';

const Ctx = createContext<React.RefObject<PdfTextExtractorHandle | null> | null>(null);

/** Mounts one hidden extractor for the whole app. */
export function PdfEngineProvider({ children }: { children: ReactNode }) {
  const ref = useRef<PdfTextExtractorHandle>(null);
  return (
    <Ctx.Provider value={ref}>
      {children}
      <PdfTextExtractor ref={ref} />
    </Ctx.Provider>
  );
}

export function usePdfExtractor() {
  const ref = useContext(Ctx);
  if (!ref) throw new Error('usePdfExtractor needs <PdfEngineProvider>');
  return {
    extract: (...a: Parameters<PdfTextExtractorHandle['extract']>) => {
      if (!ref.current) return Promise.reject(new Error('PDF engine not mounted'));
      return ref.current.extract(...a);
    },
  };
}
