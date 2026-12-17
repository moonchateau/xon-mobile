/**
 * Port of src/screens/player/Minat.jsx — city + interests. Step 1 of a new
 * player's setup (then KYC), or `?from=profil` to edit them from the profile.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Chips, CtaBar, Grid, Screen, SectionHead, SelectTile, Steps, TopBar, Txt } from '@/components/ui';
import { CITIES, KATEGORI } from '@xon/shared/mock';
import type { KategoriId } from '@xon/shared/types';
import { useMe, useStore } from '@/store/AppStore';
import { colors } from '@/theme/tokens';

export default function Minat() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromProfile = from === 'profil';
  const { api, attempt, showToast } = useStore();
  const { player, playerId } = useMe();
  const [city, setCity] = useState(player.city || '');
  const [interests, setInterests] = useState<KategoriId[]>(player.interests || []);
  const toggle = (id: KategoriId) => setInterests(interests.includes(id) ? interests.filter((x) => x !== id) : [...interests, id]);

  const save = async () => {
    if (!(await attempt(api.setProfile({ playerId, data: { city, interests } })))) return;
    if (fromProfile) {
      showToast('Kota & minat disimpan');
      router.replace('/p/profil');
    } else router.replace('/p/kyc');
  };

  return (
    <Screen
      bottom="cta"
      topBar={<TopBar title={fromProfile ? 'Kota & Minat' : ''} back={fromProfile} />}
      footer={
        <CtaBar>
          <Button title={fromProfile ? 'Simpan' : 'Lanjut ke Verifikasi Identitas'} style={styles.grow} disabled={!city || interests.length === 0} onPress={save} />
        </CtaBar>
      }>
      <View style={styles.pad}>
        {!fromProfile ? (
          <>
            <Steps count={3} current={0} style={styles.mb16} />
            <Txt v="h1">Atur feed kamu</Txt>
            <Txt color="ink2" lh={1.55} style={styles.mt8}>
              Pilih kota dan minat supaya XON menampilkan quest yang paling cocok di sekitarmu.
            </Txt>
          </>
        ) : null}

        <SectionHead title="📍 Kota" />
        <Chips wrap>
          {CITIES.map((c) => (
            <Chip key={c} active={city === c} onPress={() => setCity(c)}>
              {c}
            </Chip>
          ))}
        </Chips>

        <SectionHead
          title="🎯 Minat"
          right={
            <Txt v="xs" w={700} color="muted">
              {interests.length} dipilih
            </Txt>
          }
        />
        <Grid cols={2} gap={8}>
          {KATEGORI.map((k) => {
            const on = interests.includes(k.id);
            return (
              <SelectTile key={k.id} active={on} icon={<Txt size={22}>{k.emoji}</Txt>} onPress={() => toggle(k.id)}>
                <Txt style={styles.grow}>{k.label}</Txt>
                {on ? <Check size={16} strokeWidth={3} color={colors.primary} /> : null}
              </SelectTile>
            );
          })}
        </Grid>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  grow: { flex: 1 },
  mt8: { marginTop: 8 },
  mb16: { marginBottom: 16 },
});
