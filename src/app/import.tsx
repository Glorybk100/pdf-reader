import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { toast } from '@/components/ui';
import { books } from '@/data';
import { openBook, useImporter } from '@/features/library/importer';
import { colors, type } from '@/theme';

/** Landing screen for PDFs opened from other apps ("Open with Reader"). */
export default function ImportScreen() {
  const { uri } = useLocalSearchParams<{ uri?: string }>();
  const { importFrom } = useImporter();
  const started = useRef(false);
  useEffect(() => {
    if (!uri || started.current) return;
    started.current = true;
    const name = decodeURIComponent(uri.split('/').pop() ?? 'Shared.pdf');
    importFrom(uri, name.endsWith('.pdf') ? name : `${name}.pdf`)
      .then((id) => {
        const b = books.get(id);
        router.replace('/');
        if (b) openBook(b);
      })
      .catch((e) => {
        toast(`Couldn't open that file: ${String(e?.message ?? e)}`);
        router.replace('/');
      });
  }, [uri, importFrom]);
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        backgroundColor: colors.paper,
      }}>
      <ActivityIndicator color={colors.accent} />
      <Text style={type.body}>Adding to your library…</Text>
    </View>
  );
}
