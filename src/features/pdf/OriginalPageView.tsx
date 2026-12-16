import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';

import { colors, type } from '@/theme';

import { sendPdf, type OutlineItem, type WebViewRef } from './bridge';
import { buildPdfHtml } from './html';

export type OriginalPageViewHandle = { goto: (page: number) => void };

type Props = {
  uri: string;
  startPage?: number;
  onPage?: (page: number, total: number) => void;
  onOpened?: (total: number, outline: OutlineItem[]) => void;
  onTap?: (x: number) => void;
  /** Night reading: invert page colours. */
  dark?: boolean;
  bg?: string;
  /** Trim side margins so text is bigger on a phone. */
  crop?: boolean;
};

/** Original PDF pages (papers, and books in "Original" mode). Lazy canvas rendering, pinch zoom. */
export const OriginalPageView = forwardRef<OriginalPageViewHandle, Props>(function OriginalPageView(
  { uri, startPage = 1, onPage, onOpened, onTap, dark, bg, crop },
  ref
) {
  const web = useRef<WebViewRef>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [error, setError] = useState('');
  // Start page is baked into the HTML once per file, so later page changes don't reload it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(
    () => buildPdfHtml('view', { bg: bg ?? colors.paper, startPage, dark, crop }),
    [uri, dark, bg, crop]
  );

  useImperativeHandle(ref, () => ({
    goto: (page) => web.current?.postMessage(JSON.stringify({ type: 'goto', page })),
  }));
  useEffect(() => setState('loading'), [uri]);

  const onMessage = (e: WebViewMessageEvent) => {
    const m = JSON.parse(e.nativeEvent.data);
    if (m.type === 'ready' && web.current) sendPdf(web.current, uri).catch((x) => fail(String(x)));
    else if (m.type === 'opened') {
      setState('ok');
      onOpened?.(m.pages, m.outline);
    } else if (m.type === 'page') onPage?.(m.page, m.total);
    else if (m.type === 'tap') onTap?.(m.x);
    else if (m.type === 'error') fail(m.message);
  };
  const fail = (msg: string) => {
    setError(msg);
    setState('error');
  };

  return (
    <View style={styles.fill}>
      <WebView
        ref={web}
        source={{ html }}
        originWhitelist={['*']}
        onMessage={onMessage}
        style={styles.fill}
        setBuiltInZoomControls
        setDisplayZoomControls={false}
        overScrollMode="never"
      />
      {state !== 'ok' && (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          {state === 'loading' ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Text style={type.body}>{`Couldn't open this PDF. ${error}`}</Text>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.paper },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.paper,
  },
});
