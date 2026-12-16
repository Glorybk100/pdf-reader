import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button, Chip, IconButton, Sheet, toast } from '@/components/ui';
import { useSettings, words } from '@/data';
import { colors, fonts, type } from '@/theme';

import { lookup, type Entry } from './lookup';

type Props = { word: string | null; context?: string; bookId?: string; onClose: () => void };

/** Long-press a word -> definition card. Offline WordNet, optional online pronunciation. */
export function DictionarySheet({ word, context, bookId, onClose }: Props) {
  const settings = useSettings();
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);
  useEffect(() => {
    if (!word) return;
    let live = true;
    setEntry(undefined);
    lookup(word, settings.dictionaryOnline).then((e) => live && setEntry(e));
    return () => {
      live = false;
    };
  }, [word, settings.dictionaryOnline]);

  if (!word) return null;
  const saved = entry ? words.has(entry.word) : false;
  const first = entry?.senses[0];
  return (
    <Sheet visible onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 28, color: colors.ink }}>
            {entry?.word ?? word}
          </Text>
          {first && (
            <Text style={{ fontFamily: fonts.bookItalic, fontSize: 13, color: colors.muted }}>
              {first.pos}
              {entry?.phonetic ? ` · ${entry.phonetic}` : ''}
            </Text>
          )}
        </View>
        <IconButton
          name="speak"
          label="Pronounce"
          color={colors.accent}
          bg={colors.soft}
          onPress={() => Speech.speak(entry?.word ?? word, { language: 'en' })}
        />
      </View>
      {entry === undefined ? (
        <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />
      ) : entry === null ? (
        <Text style={[type.body, { color: colors.muted }]}>No definition found for “{word}”.</Text>
      ) : (
        <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 10 }}>
          {entry.senses.slice(0, 6).map((s, i) => (
            <View key={i} style={{ gap: 4 }}>
              <Text
                style={{ fontFamily: fonts.book, fontSize: 17, lineHeight: 25, color: colors.ink }}>
                <Text style={{ fontFamily: fonts.bookBold, color: colors.accent }}>{i + 1}. </Text>
                {i > 0 && s.pos !== entry.senses[i - 1].pos ? (
                  <Text style={{ fontFamily: fonts.bookItalic, color: colors.muted }}>
                    ({s.pos}){' '}
                  </Text>
                ) : null}
                {s.def}
              </Text>
              {!!s.ex && (
                <Text
                  style={{
                    fontFamily: fonts.bookItalic,
                    fontSize: 15,
                    lineHeight: 22,
                    color: colors.muted,
                  }}>
                  “{s.ex.split(' | ')[0]}”
                </Text>
              )}
            </View>
          ))}
          {!!first?.synonyms.length && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {first.synonyms.slice(0, 4).map((s) => (
                <Chip key={s} label={s} />
              ))}
            </View>
          )}
        </ScrollView>
      )}
      <Text style={type.caption}>
        {entry?.source === 'online'
          ? 'Online dictionary'
          : 'Offline dictionary · works without internet'}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          title={saved ? 'In your word list' : 'Save to word list'}
          style={{ flex: 1 }}
          variant={saved ? 'soft' : 'primary'}
          onPress={() => {
            if (!entry || saved) return;
            words.add({ word: entry.word, definition: entry.senses[0]?.def, context, bookId });
            toast(`Saved “${entry.word}”`);
            onClose();
          }}
        />
        <Button title="Close" variant="outline" style={{ flex: 1 }} onPress={onClose} />
      </View>
    </Sheet>
  );
}
