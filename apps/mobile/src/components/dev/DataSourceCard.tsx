/** Dev menu: mock data on this phone, or the XON server on the PC. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Field, Input, SegTabs, Txt } from '@/components/ui';
import { resetTo } from '@/navigation/routes';
import { cleanServerUrl, setDataSource, suggestedServerUrl, type DataSource } from '@/services/dataSource';
import { fetchWithTimeout } from '@/services/net';
import { useStore } from '@/store/AppStore';
import { ApiError, checkServer } from '@xon/shared/client';

/** Leave the signed-in screens first: the new source may have nobody signed in. */
function switchTo(source: DataSource) {
  resetTo('/');
  setTimeout(() => setDataSource(source), 50);
}

export function DataSourceCard() {
  const { source, offline, showToast } = useStore();
  const [tab, setTab] = useState(source.kind);
  const [url, setUrl] = useState(source.url || suggestedServerUrl());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const connected = source.kind === 'server';
  const address = cleanServerUrl(url);

  const connect = async () => {
    if (!address) return setError('Alamat tidak valid. Contoh: http://192.168.1.5:3000');
    setBusy(true);
    setError('');
    try {
      const { dev } = await checkServer(address, fetchWithTimeout);
      showToast(`Terhubung ke server${dev ? ' dev' : ''}`);
      switchTo({ kind: 'server', url: address, dev });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setBusy(false);
    }
  };
  const toMock = () => {
    showToast('Memakai data contoh di HP', 'info');
    switchTo({ ...source, kind: 'mock' });
  };

  return (
    <Card>
      <SegTabs
        items={[
          { key: 'mock', label: 'Contoh (HP)' },
          { key: 'server', label: 'Server' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'mock' ? (
        <>
          <Txt v="xs" color="muted" lh={1.5} style={styles.mt8}>
            Data contoh dari mockup, hanya di HP ini. Tidak perlu koneksi.
          </Txt>
          {connected ? <Button block size="sm" variant="softTeal" title="Pakai data contoh" style={styles.mt12} onPress={toMock} /> : null}
        </>
      ) : (
        <View style={styles.mt12}>
          <Field label="Alamat server" hint={error || (connected ? `Terhubung${source.dev ? ' · server dev' : ''}${offline ? ' · sedang tidak bisa dihubungi' : ''}` : undefined)}>
            <Input value={url} onChangeText={setUrl} error={!!error} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="http://192.168.1.5:3000" />
          </Field>
          <Txt v="xs" color="muted" lh={1.5}>
            Jalankan `npm run api` di PC, lalu sambungkan HP ke Wi-Fi yang sama. Login dan data di server terpisah dari data contoh.
          </Txt>
          {!connected || address !== source.url ? <Button block size="sm" variant="softTeal" title={busy ? 'Menyambungkan…' : 'Sambungkan'} disabled={busy} style={styles.mt12} onPress={connect} /> : null}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
});
