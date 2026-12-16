import { File } from 'expo-file-system';
import type { ComponentRef } from 'react';
import type WebView from 'react-native-webview';

export type WebViewRef = ComponentRef<typeof WebView>;

const CHUNK = 512 * 1024;

/** Streams a local PDF into the pdf.js WebView as base64 chunks. */
export async function sendPdf(web: WebViewRef, uri: string) {
  const data = await new File(uri).base64();
  for (let i = 0; i < data.length; i += CHUNK) {
    const last = i + CHUNK >= data.length;
    web.postMessage(JSON.stringify({ type: 'chunk', data: data.slice(i, i + CHUNK), last }));
    // Yield so the bridge doesn't choke on very large books.
    await new Promise((r) => setTimeout(r, 0));
  }
}

export type OutlineItem = { title: string; page: number | null; depth: number };
