import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';

import { DevGesture } from '@/components/dev/DevTrigger';
import { ToastHost } from '@/components/ui/Overlay';
import { AppStoreProvider, useStoreReady } from '@/store/AppStore';
import { fontAssets } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();
SystemUI.setBackgroundColorAsync(colors.bg);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  return (
    <AppStoreProvider>
      <Root fontsReady={fontsLoaded || !!fontError} />
    </AppStoreProvider>
  );
}

/** Keeps the native splash up until fonts and stored data are loaded. */
function Root({ fontsReady }: { fontsReady: boolean }) {
  const storeReady = useStoreReady();
  const ready = fontsReady && storeReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <DevGesture>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="peran" options={{ animation: 'fade' }} />
        <Stack.Screen name="p" options={{ animation: 'fade' }} />
        <Stack.Screen name="b" options={{ animation: 'fade' }} />
        <Stack.Screen name="sukses" options={{ animation: 'fade' }} />
        {/* Hidden dev menu (stands in for the mockup's Panel Demo). */}
        <Stack.Screen name="dev/index" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      {/* `.toast` floats above every screen, like the mockup's phone frame. */}
      <ToastHost />
    </DevGesture>
  );
}
