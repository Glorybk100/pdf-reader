import { Fraunces_400Regular, Fraunces_500Medium, useFonts } from '@expo-google-fonts/fraunces';
import {
  NunitoSans_400Regular,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
} from '@expo-google-fonts/nunito-sans';
import {
  SourceSerif4_400Regular,
  SourceSerif4_400Regular_Italic,
  SourceSerif4_600SemiBold,
} from '@expo-google-fonts/source-serif-4';

import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible';
import { Literata_400Regular } from '@expo-google-fonts/literata';
import { Lora_400Regular } from '@expo-google-fonts/lora';

/** Loads every font named in tokens.ts. Returns [loaded, error]. */
export function useAppFonts() {
  return useFonts({
    Fraunces_400Regular,
    Fraunces_500Medium,
    SourceSerif4_400Regular,
    SourceSerif4_400Regular_Italic,
    SourceSerif4_600SemiBold,
    NunitoSans_400Regular,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    // v2 reading fonts
    Literata_400Regular,
    Lora_400Regular,
    AtkinsonHyperlegible_400Regular,
  });
}
