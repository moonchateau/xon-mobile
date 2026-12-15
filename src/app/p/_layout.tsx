/** Player area (`/p/*`), behind the mockup's role guard. */
import { Stack } from 'expo-router';

import { Guard } from '@/navigation/Guard';
import { colors } from '@/theme/tokens';

export default function PlayerLayout() {
  return (
    <Guard role="player">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      </Stack>
    </Guard>
  );
}
