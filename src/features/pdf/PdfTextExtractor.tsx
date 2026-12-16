import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';

import type { PageText } from '@/features/reflow';

import { sendPdf, type OutlineItem, type WebViewRef } from './bridge';
import { buildPdfHtml } from './html';

export type ExtractResult = {
  pages: PageText[];
  totalPages: number;
  outline: OutlineItem[];
  /** Page 1 as a base64 JPEG (360px wide), for the library cover. */
  cover: string | null;
};
export type PdfTextExtractorHandle = {
  extract: (
    uri: string,
    onProgress?: (done: number, total: number) => void
  ) => Promise<ExtractResult>;
};

type Job = {
  uri: string;
  resolve: (r: ExtractResult) => void;
  reject: (e: Error) => void;
  onProgress?: (d: number, t: number) => void;
  total: number;
  outline: OutlineItem[];
  got: PageText[];
};

/**
 * Invisible WebView that turns a PDF into positioned text lines (one job at a time).
 * Mount once near the app root; use through usePdfExtractor().
 */
export const PdfTextExtractor = forwardRef<PdfTextExtractorHandle>(
  function PdfTextExtractor(_, ref) {
    const web = useRef<WebViewRef>(null);
    const ready = useRef(false);
    const job = useRef<Job | null>(null);
    const queue = useRef<Job[]>([]);
    const html = useMemo(() => buildPdfHtml('extract'), []);
    const [key, setKey] = useKeyState();

    // Watchdog: if the page goes quiet for 90 s mid-job, give up instead of hanging the import.
    const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
    const kick = () => {
      if (watchdog.current) clearTimeout(watchdog.current);
      watchdog.current = job.current
        ? setTimeout(() => fail(new Error('Reading the PDF timed out')), 90_000)
        : null;
    };
    const start = () => {
      if (job.current || !ready.current || !web.current) return;
      const next = queue.current.shift();
      if (!next) return;
      job.current = next;
      kick();
      sendPdf(web.current, next.uri).catch(fail);
    };
    const fail = (e: unknown) => {
      if (watchdog.current) clearTimeout(watchdog.current);
      job.current?.reject(e instanceof Error ? e : new Error(String(e)));
      job.current = null;
      ready.current = false;
      setKey(); // fresh page for the next job
    };

    useImperativeHandle(ref, () => ({
      extract: (uri, onProgress) =>
        new Promise((resolve, reject) => {
          queue.current.push({ uri, resolve, reject, onProgress, total: 0, outline: [], got: [] });
          start();
        }),
    }));

    const onMessage = (e: WebViewMessageEvent) => {
      const m = JSON.parse(e.nativeEvent.data);
      const j = job.current;
      if (j) kick();
      switch (m.type) {
        case 'ready':
          ready.current = true;
          start();
          break;
        case 'opened':
          if (j) Object.assign(j, { total: m.pages, outline: m.outline });
          break;
        case 'progress':
          j?.onProgress?.(m.done, m.total);
          break;
        case 'batch':
          j?.got.push(...m.pages);
          break;
        case 'pages':
          if (j)
            j.resolve({
              pages: [...j.got, ...m.pages],
              totalPages: j.total,
              outline: j.outline,
              cover: m.cover ?? null,
            });
          job.current = null;
          kick(); // clears the watchdog
          ready.current = false;
          setKey(); // reload page to free pdf.js memory, then continue the queue
          break;
        case 'error':
          fail(new Error(m.message));
          break;
      }
    };

    return (
      <View style={styles.hidden} pointerEvents="none">
        <WebView
          key={key}
          ref={web}
          source={{ html }}
          originWhitelist={['*']}
          onMessage={onMessage}
          javaScriptEnabled
          onContentProcessDidTerminate={() => fail(new Error('PDF engine crashed'))}
          onRenderProcessGone={() => fail(new Error('PDF engine crashed'))}
        />
      </View>
    );
  }
);

function useKeyState(): [number, () => void] {
  const [k, setK] = useState(0);
  return [k, () => setK((x) => x + 1)];
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, left: -10, top: -10 },
});
