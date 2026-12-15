/** Brand area (`/b/*`), behind the mockup's role guard. */
import { Stack } from 'expo-router';

import { Guard } from '@/navigation/Guard';
import { colors } from '@/theme/tokens';

export default function BrandLayout() {
  return (
    <Guard role="brand">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      </Stack>
    </Guard>
  );
}
