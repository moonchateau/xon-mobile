/** Port of Kyc.jsx `Wait`: spinner + "Memeriksa…" while a simulated check runs, then the result. */
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { Row, Spinner, Txt } from '@/components/ui';

export function Wait({ running, children }: { running: boolean; children: ReactNode }) {
  if (!running) return <>{children}</>;
  return (
    <Row style={styles.wait}>
      <Spinner />
      <Txt v="small" color="ink2">
        Memeriksa…
      </Txt>
    </Row>
  );
}

const styles = StyleSheet.create({
  wait: { paddingVertical: 10 },
});
