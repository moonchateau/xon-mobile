/**
 * Port of src/screens/shared/Notifikasi.jsx — notification list for a role
 * (player now, brand in phase 6). Tapping marks the item read and follows its
 * `link` (a mockup path that is also an app route).
 */
import { router, type Href } from 'expo-router';
import { AlertTriangle, Briefcase, CheckCheck, ClipboardCheck, Flag, Flame, Gavel, Mail, ShieldCheck, Star, TrendingUp, UserPlus, Wallet, XCircle } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Empty, Grow, ListIc, Row, Screen, TopBar, Txt, type IconComponent } from '@/components/ui';
import type { NotifIcon, Role } from '@xon/shared/types';
import { useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';
import { waktuLalu } from '@xon/shared/format';

const ICONS: Record<NotifIcon, [IconComponent, string, string]> = {
  quest: [Briefcase, 'primary', 'primary50'],
  review: [ClipboardCheck, 'warning', 'warning50'],
  money: [Wallet, 'success', 'success50'],
  star: [Star, 'primary', 'primary50'],
  user: [UserPlus, 'info', 'info50'],
  reject: [XCircle, 'danger', 'danger50'],
  dispute: [Gavel, 'warning', 'warning50'],
  streak: [Flame, 'warning', 'warning50'],
  level: [TrendingUp, 'teal', 'teal50'],
  invite: [Mail, 'teal', 'teal50'],
  shield: [ShieldCheck, 'teal', 'teal50'],
  report: [Flag, 'danger', 'danger50'],
  warning: [AlertTriangle, 'danger', 'danger50'],
};

export function Notifikasi({ role }: { role: Role }) {
  const { state, api, attempt } = useStore();
  const to = role === 'player' ? state.auth.playerId : role === 'brand' ? state.auth.brandId : 'admin';
  const list = state.notifs.filter((n) => n.role === role && n.to === to).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const unread = list.filter((n) => !n.read).length;

  return (
    <Screen
      bottom="nav"
      topBar={
        <TopBar
          title="Notifikasi"
          variant="surface"
          right={unread > 0 && to ? <Button title="Tandai dibaca" variant="soft" size="sm" icon={CheckCheck} iconSize={15} onPress={() => attempt(api.readNotifs({ role, to }), { block: false })} /> : null}
        />
      }>
      {list.length === 0 ? (
        <Empty emoji="🔔" title="Belum ada notifikasi" text="Kabar terbaru akan muncul di sini." />
      ) : (
        list.map((n) => {
          const [icon, c, bg] = ICONS[n.icon] ?? ICONS.quest;
          return (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              style={[styles.item, !n.read && styles.unread]}
              onPress={() => {
                attempt(api.readNotif({ id: n.id }), { block: false });
                if (n.link) router.push(n.link as Href);
              }}>
              <ListIc icon={icon} bg={bg} color={c} iconSize={19} />
              <Grow>
                <Row between gap={6}>
                  <Txt v="small" w={700} style={styles.title}>
                    {n.title}
                  </Txt>
                  {!n.read ? <View style={styles.dot} /> : null}
                </Row>
                <Txt v="xs" color="ink2" lh={1.45} numberOfLines={2} style={styles.body}>
                  {n.body}
                </Txt>
                <Txt v="xs" color="muted" style={styles.date}>
                  {waktuLalu(n.date)}
                </Txt>
              </Grow>
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.bg },
  unread: { backgroundColor: colors.surface },
  title: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 2, backgroundColor: colors.primary, flexShrink: 0 },
  body: { marginTop: 3 },
  date: { marginTop: 4 },
});
