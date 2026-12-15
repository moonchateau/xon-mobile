/**
 * Port of `BrandTabs` (Layout.jsx): four tabs around the yellow "+" (new
 * quest); the "Quest" badge counts proofs waiting for review.
 */
import { router, usePathname, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { Home, LayoutGrid, User, Wallet } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { BottomNav, type IconComponent } from '@/components/ui';
import { useBrandSubmissions } from '@/store/AppStore';

const TABS: { name: string; href: Href; label: string; icon: IconComponent }[] = [
  { name: 'beranda', href: '/b/beranda', label: 'Beranda', icon: Home },
  { name: 'quest', href: '/b/quest', label: 'Quest', icon: LayoutGrid },
  { name: 'dompet', href: '/b/dompet', label: 'Dompet', icon: Wallet },
  { name: 'profil', href: '/b/profil', label: 'Profil', icon: User },
];

export default function BrandTabs() {
  const pathname = usePathname();
  const pending = useBrandSubmissions().filter((p) => p.status === 'ditinjau').length;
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
          badge: t.name === 'quest' ? pending : undefined,
          onPress: () => router.navigate(t.href),
        }))}
        fab={{ label: 'Buat Quest', onPress: () => router.push('/b/buat') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
});
