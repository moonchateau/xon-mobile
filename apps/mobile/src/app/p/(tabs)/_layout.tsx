/**
 * Port of `PlayerTabs` (Layout.jsx): five tabs with the bottom nav; the
 * "Quest Saya" badge counts quests in progress or rejected.
 * Headless expo-router tabs keep each tab's scroll position; the bar itself
 * is the kit's `BottomNav`.
 */
import { router, usePathname, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { Briefcase, Compass, Home, User, Wallet } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { BottomNav, type IconComponent } from '@/components/ui';
import { useStore } from '@/store/AppStore';

const TABS: { name: string; href: Href; label: string; icon: IconComponent }[] = [
  { name: 'beranda', href: '/p/beranda', label: 'Beranda', icon: Home },
  { name: 'jelajah', href: '/p/jelajah', label: 'Jelajah', icon: Compass },
  { name: 'quest', href: '/p/quest', label: 'Quest Saya', icon: Briefcase },
  { name: 'dompet', href: '/p/dompet', label: 'Dompet', icon: Wallet },
  { name: 'profil', href: '/p/profil', label: 'Profil', icon: User },
];

export default function PlayerTabs() {
  const pathname = usePathname();
  const { state } = useStore();
  const active = state.participations.filter((p) => p.playerId === state.auth.playerId && ['berjalan', 'ditolak'].includes(p.status)).length;
  return (
    <Tabs style={styles.flex}>
      {/* flex: 1 lets the slot shrink to the screen on web (its default is flexShrink: 0). */}
      <TabSlot style={styles.flex} />
      <TabList style={styles.hidden}>
        {TABS.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href} />
        ))}
      </TabList>
      <BottomNav
        items={TABS.map((t) => ({
          key: t.name,
          label: t.label,
          icon: t.icon,
          active: pathname === t.href,
          badge: t.name === 'quest' ? active : undefined,
          onPress: () => router.navigate(t.href),
        }))}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
});
