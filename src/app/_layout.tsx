import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ToastHost } from '@/components/ui';
import { migrate } from '@/data';
import { PdfEngineProvider } from '@/features/pdf';
import { colors, useAppFonts } from '@/theme';

SplashScreen.preventAutoHideAsync();
migrate();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const ready = fontsLoaded || fontError != null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <PdfEngineProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reader/[id]" options={{ animation: 'fade' }} />
        <Stack.Screen name="contents/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen
          name="note/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="stats" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="words" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="import" options={{ animation: 'fade' }} />
      </Stack>
      <ToastHost />
    </PdfEngineProvider>
  );
}
